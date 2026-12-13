import json
import os
import sqlite3
from contextlib import contextmanager
from uuid import UUID

from appointment_store import (
    AppointmentConflict, AppointmentInput, AppointmentRecord, conflicts,
)
from patient_store import (
    PatientConflict, PatientNotFound, PatientRegistration, PatientRecord, StoreUnavailable,
)

APPOINTMENT_COLUMNS = (
    "patient_id, doctor_name, date, time, duration, type, status, notes, chair_number"
)

COLUMNS = (
    "name, email, phone, age, date_of_birth, gender, status, external_id, address, "
    "emergency_contact_name, emergency_contact_phone, emergency_contact_relationship, "
    "insurance_provider, insurance_policy_number, chart"
)
NEW_COLUMNS = (
    "date_of_birth", "gender", "status", "external_id", "address",
    "emergency_contact_name", "emergency_contact_phone", "emergency_contact_relationship",
    "insurance_provider", "insurance_policy_number", "chart",
)


def record(row: sqlite3.Row) -> PatientRecord:
    fields = dict(row)
    fields["id"] = UUID(row["id"])
    fields["chart"] = json.loads(row["chart"] or "{}")
    return PatientRecord(**fields)


class SqlitePatientStore:
    """File-backed adapter for small single-practice installations.

    The database file is selected with DAAMA_SQLITE_PATH (default
    /data/patients.sqlite3); mount a volume there to keep registrations.
    """

    def __init__(self, path: str | None = None):
        self.path = path or os.environ.get("DAAMA_SQLITE_PATH", "/data/patients.sqlite3")

    @contextmanager
    def connection(self):
        db = None
        try:
            db = sqlite3.connect(self.path, timeout=5)
            db.row_factory = sqlite3.Row
            db.execute("PRAGMA busy_timeout = 5000")
            yield db
            db.commit()
        except sqlite3.Error:
            raise StoreUnavailable from None
        finally:
            if db is not None:
                db.close()

    def initialize(self) -> None:
        with self.connection() as db:
            db.execute("""
                CREATE TABLE IF NOT EXISTS patients (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    email TEXT,
                    phone TEXT,
                    age INTEGER CHECK (age BETWEEN 0 AND 130),
                    date_of_birth TEXT, gender TEXT, status TEXT, external_id TEXT,
                    address TEXT, emergency_contact_name TEXT, emergency_contact_phone TEXT,
                    emergency_contact_relationship TEXT, insurance_provider TEXT,
                    insurance_policy_number TEXT, chart TEXT NOT NULL DEFAULT '{}'
                )
            """)
            existing = {row[1] for row in db.execute("PRAGMA table_info(patients)")}
            for column in NEW_COLUMNS:
                if column not in existing:
                    definition = "TEXT NOT NULL DEFAULT '{}'" if column == "chart" else "TEXT"
                    db.execute(f"ALTER TABLE patients ADD COLUMN {column} {definition}")
            db.execute("""
                CREATE TABLE IF NOT EXISTS appointments (
                    id TEXT PRIMARY KEY,
                    patient_id TEXT NOT NULL,
                    doctor_name TEXT NOT NULL DEFAULT '',
                    date TEXT NOT NULL,
                    time TEXT NOT NULL,
                    duration INTEGER NOT NULL DEFAULT 30 CHECK (duration BETWEEN 5 AND 480),
                    type TEXT NOT NULL DEFAULT 'Other',
                    status TEXT NOT NULL DEFAULT 'scheduled',
                    notes TEXT,
                    chair_number INTEGER CHECK (chair_number BETWEEN 1 AND 50)
                )
            """)

    def ready(self) -> None:
        with self.connection() as db:
            db.execute("SELECT id FROM patients LIMIT 0")

    def list_patients(self) -> list[PatientRecord]:
        with self.connection() as db:
            rows = db.execute(f"SELECT id, {COLUMNS} FROM patients ORDER BY lower(name), id")
            return [record(row) for row in rows]

    def get(self, patient_id: UUID) -> PatientRecord:
        with self.connection() as db:
            row = db.execute("SELECT id, " + COLUMNS + " FROM patients WHERE id = ?",
                             (str(patient_id),)).fetchone()
            if row is None:
                raise PatientNotFound
            return record(row)

    def register(self, patient_id: UUID, patient: PatientRegistration) -> PatientRecord:
        expected = PatientRecord(id=patient_id, **patient.model_dump())
        stored_values = expected.model_dump()
        stored_values["id"] = str(patient_id)
        stored_values["chart"] = json.dumps(stored_values["chart"])
        placeholders = ", ".join(f":{column}" for column in ("id, " + COLUMNS).split(", "))
        with self.connection() as db:
            db.execute(f"""
                INSERT OR IGNORE INTO patients (id, {COLUMNS})
                VALUES ({placeholders})
            """, stored_values)
            row = db.execute("SELECT id, " + COLUMNS + " FROM patients WHERE id = ?",
                             (str(patient_id),)).fetchone()
            stored = record(row)
            if stored != expected:
                raise PatientConflict
            return stored

    def update(self, patient_id: UUID, patient: PatientRegistration) -> PatientRecord:
        expected = PatientRecord(id=patient_id, **patient.model_dump())
        stored_values = expected.model_dump()
        stored_values["chart"] = json.dumps(stored_values["chart"])
        stored_values["patient_id"] = str(patient_id)
        assignments = ", ".join(f"{column} = :{column}" for column in COLUMNS.split(", "))
        with self.connection() as db:
            cursor = db.execute(f"UPDATE patients SET {assignments} WHERE id = :patient_id", stored_values)
            if cursor.rowcount == 0:
                raise PatientNotFound
            row = db.execute("SELECT id, " + COLUMNS + " FROM patients WHERE id = ?",
                             (str(patient_id),)).fetchone()
            return record(row)

    def delete(self, patient_id: UUID) -> None:
        with self.connection() as db:
            db.execute("DELETE FROM appointments WHERE patient_id = ?", (str(patient_id),))
            cursor = db.execute("DELETE FROM patients WHERE id = ?", (str(patient_id),))
            if cursor.rowcount == 0:
                raise PatientNotFound


def appointment_record(row: sqlite3.Row) -> AppointmentRecord:
    return AppointmentRecord(**{**dict(row), "id": UUID(row["id"])})


class SqliteAppointmentStore(SqlitePatientStore):
    def require_patient(self, db: sqlite3.Connection, patient_id: str) -> None:
        if db.execute("SELECT id FROM patients WHERE id = ?", (patient_id,)).fetchone() is None:
            raise PatientNotFound

    def check_overlap(self, db: sqlite3.Connection, candidate: AppointmentInput, exclude_id: str) -> None:
        rows = db.execute(f"SELECT {APPOINTMENT_COLUMNS} FROM appointments WHERE id <> ?",
                          (exclude_id,)).fetchall()
        if conflicts(candidate, [AppointmentInput(**dict(row)) for row in rows]):
            raise AppointmentConflict

    def list_appointments(self, from_date: str | None, to_date: str | None,
                          patient_id: str | None = None) -> list[AppointmentRecord]:
        with self.connection() as db:
            rows = db.execute(f"""
                SELECT id, {APPOINTMENT_COLUMNS} FROM appointments
                WHERE (? IS NULL OR date >= ?) AND (? IS NULL OR date <= ?)
                  AND (? IS NULL OR patient_id = ?)
                ORDER BY date, time, id
            """, (from_date, from_date, to_date, to_date, patient_id, patient_id)).fetchall()
            return [appointment_record(row) for row in rows]

    def register_appointment(self, appointment_id: UUID, appointment: AppointmentInput) -> AppointmentRecord:
        expected = AppointmentRecord(id=appointment_id, **appointment.model_dump())
        stored_values = expected.model_dump()
        stored_values["id"] = str(appointment_id)
        placeholders = ", ".join(f":{column}" for column in ("id, " + APPOINTMENT_COLUMNS).split(", "))
        with self.connection() as db:
            self.require_patient(db, appointment.patient_id)
            self.check_overlap(db, appointment, str(appointment_id))
            db.execute(f"""
                INSERT OR IGNORE INTO appointments (id, {APPOINTMENT_COLUMNS})
                VALUES ({placeholders})
            """, stored_values)
            row = db.execute("SELECT id, " + APPOINTMENT_COLUMNS + " FROM appointments WHERE id = ?",
                             (str(appointment_id),)).fetchone()
            stored = appointment_record(row)
            if stored != expected:
                raise AppointmentConflict
            return stored

    def update_appointment(self, appointment_id: UUID, appointment: AppointmentInput) -> AppointmentRecord:
        expected = AppointmentRecord(id=appointment_id, **appointment.model_dump())
        stored_values = expected.model_dump()
        stored_values["patient_id"] = str(stored_values["patient_id"])
        stored_values["appointment_id"] = str(appointment_id)
        assignments = ", ".join(f"{column} = :{column}" for column in APPOINTMENT_COLUMNS.split(", "))
        with self.connection() as db:
            self.require_patient(db, appointment.patient_id)
            self.check_overlap(db, appointment, str(appointment_id))
            cursor = db.execute(f"UPDATE appointments SET {assignments} WHERE id = :appointment_id", stored_values)
            if cursor.rowcount == 0:
                raise PatientNotFound
            row = db.execute("SELECT id, " + APPOINTMENT_COLUMNS + " FROM appointments WHERE id = ?",
                             (str(appointment_id),)).fetchone()
            return appointment_record(row)

    def delete_appointment(self, appointment_id: UUID) -> None:
        with self.connection() as db:
            cursor = db.execute("DELETE FROM appointments WHERE id = ?", (str(appointment_id),))
            if cursor.rowcount == 0:
                raise PatientNotFound


def create_store() -> SqliteAppointmentStore:
    return SqliteAppointmentStore()
