from contextlib import contextmanager
from uuid import UUID

import psycopg
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb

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
    "insurance_provider", "insurance_policy_number",
)


@contextmanager
def connection():
    try:
        with psycopg.connect(connect_timeout=3, row_factory=dict_row) as db:
            yield db
    except psycopg.Error:
        raise StoreUnavailable from None


def values(expected: PatientRecord) -> dict:
    dumped = expected.model_dump()
    dumped["chart"] = Jsonb(dumped["chart"])
    return dumped


class PostgresPatientStore:
    def initialize(self) -> None:
        with connection() as db:
            db.execute("SELECT pg_advisory_xact_lock(73612816)")
            db.execute("""
                CREATE TABLE IF NOT EXISTS patients (
                    id uuid PRIMARY KEY,
                    name text NOT NULL,
                    email text,
                    phone text,
                    age integer CHECK (age BETWEEN 0 AND 130),
                    date_of_birth text, gender text, status text, external_id text,
                    address text, emergency_contact_name text, emergency_contact_phone text,
                    emergency_contact_relationship text, insurance_provider text,
                    insurance_policy_number text, chart jsonb NOT NULL DEFAULT '{}'::jsonb
                )
            """)
            for column in NEW_COLUMNS:
                db.execute(f"ALTER TABLE patients ADD COLUMN IF NOT EXISTS {column} text")
            db.execute("ALTER TABLE patients ADD COLUMN IF NOT EXISTS chart jsonb NOT NULL DEFAULT '{}'::jsonb")
            db.execute("""
                CREATE TABLE IF NOT EXISTS appointments (
                    id uuid PRIMARY KEY,
                    patient_id uuid NOT NULL,
                    doctor_name text NOT NULL DEFAULT '',
                    date text NOT NULL,
                    time text NOT NULL,
                    duration integer NOT NULL DEFAULT 30 CHECK (duration BETWEEN 5 AND 480),
                    type text NOT NULL DEFAULT 'Other',
                    status text NOT NULL DEFAULT 'scheduled',
                    notes text,
                    chair_number integer CHECK (chair_number BETWEEN 1 AND 50)
                )
            """)

    def ready(self) -> None:
        with connection() as db:
            db.execute("SELECT id FROM patients LIMIT 0")

    def list_patients(self) -> list[PatientRecord]:
        with connection() as db:
            rows = db.execute(f"SELECT id, {COLUMNS} FROM patients ORDER BY lower(name), id")
            return [PatientRecord(**row) for row in rows]

    def get(self, patient_id: UUID) -> PatientRecord:
        with connection() as db:
            row = db.execute("SELECT id, " + COLUMNS + " FROM patients WHERE id = %s",
                             (patient_id,)).fetchone()
            if row is None:
                raise PatientNotFound
            return PatientRecord(**row)

    def register(self, patient_id: UUID, patient: PatientRegistration) -> PatientRecord:
        expected = PatientRecord(id=patient_id, **patient.model_dump())
        placeholders = ", ".join(f"%({column})s" for column in COLUMNS.split(", "))
        with connection() as db:
            db.execute(f"""
                INSERT INTO patients (id, {COLUMNS})
                VALUES (%(id)s, {placeholders})
                ON CONFLICT (id) DO NOTHING
            """, values(expected))
            row = db.execute("SELECT id, " + COLUMNS + " FROM patients WHERE id = %s",
                             (patient_id,)).fetchone()
            stored = PatientRecord(**row)
            if stored != expected:
                raise PatientConflict
            return stored

    def update(self, patient_id: UUID, patient: PatientRegistration) -> PatientRecord:
        expected = PatientRecord(id=patient_id, **patient.model_dump())
        assignments = ", ".join(f"{column} = %({column})s" for column in COLUMNS.split(", "))
        params = values(expected)
        params["patient_id"] = patient_id
        with connection() as db:
            cursor = db.execute(f"UPDATE patients SET {assignments} WHERE id = %(patient_id)s", params)
            if cursor.rowcount == 0:
                raise PatientNotFound
            row = db.execute("SELECT id, " + COLUMNS + " FROM patients WHERE id = %s",
                             (patient_id,)).fetchone()
            return PatientRecord(**row)

    def delete(self, patient_id: UUID) -> None:
        with connection() as db:
            db.execute("DELETE FROM appointments WHERE patient_id = %s", (patient_id,))
            cursor = db.execute("DELETE FROM patients WHERE id = %s", (patient_id,))
            if cursor.rowcount == 0:
                raise PatientNotFound


def appointment_record(row: dict) -> AppointmentRecord:
    return AppointmentRecord(**{**row, "patient_id": str(row["patient_id"])})


def appointment_values(expected: AppointmentRecord) -> dict:
    dumped = expected.model_dump()
    dumped["patient_id"] = UUID(dumped["patient_id"])
    return dumped


def require_patient(db, patient_id: str) -> None:
    if db.execute("SELECT id FROM patients WHERE id = %s", (UUID(patient_id),)).fetchone() is None:
        raise PatientNotFound


def check_overlap(db, candidate: AppointmentInput, exclude_id: UUID) -> None:
    rows = db.execute(f"SELECT {APPOINTMENT_COLUMNS} FROM appointments WHERE id <> %s",
                      (exclude_id,)).fetchall()
    others = [AppointmentInput(**{**row, "patient_id": str(row["patient_id"])}) for row in rows]
    if conflicts(candidate, others):
        raise AppointmentConflict


class PostgresAppointmentStore(PostgresPatientStore):
    def list_appointments(self, from_date: str | None, to_date: str | None,
                          patient_id: str | None = None) -> list[AppointmentRecord]:
        with connection() as db:
            rows = db.execute(f"""
                SELECT id, {APPOINTMENT_COLUMNS} FROM appointments
                WHERE (%s::text IS NULL OR date >= %s) AND (%s::text IS NULL OR date <= %s)
                  AND (%s::uuid IS NULL OR patient_id = %s::uuid)
                ORDER BY date, time, id
            """, (from_date, from_date, to_date, to_date, patient_id, patient_id)).fetchall()
            return [appointment_record(row) for row in rows]

    def register_appointment(self, appointment_id: UUID, appointment: AppointmentInput) -> AppointmentRecord:
        expected = AppointmentRecord(id=appointment_id, **appointment.model_dump())
        placeholders = ", ".join(f"%({column})s" for column in APPOINTMENT_COLUMNS.split(", "))
        with connection() as db:
            require_patient(db, appointment.patient_id)
            check_overlap(db, appointment, appointment_id)
            db.execute(f"""
                INSERT INTO appointments (id, {APPOINTMENT_COLUMNS})
                VALUES (%(id)s, {placeholders})
                ON CONFLICT (id) DO NOTHING
            """, appointment_values(expected))
            row = db.execute("SELECT id, " + APPOINTMENT_COLUMNS + " FROM appointments WHERE id = %s",
                             (appointment_id,)).fetchone()
            stored = appointment_record(row)
            if stored != expected:
                raise AppointmentConflict
            return stored

    def update_appointment(self, appointment_id: UUID, appointment: AppointmentInput) -> AppointmentRecord:
        expected = AppointmentRecord(id=appointment_id, **appointment.model_dump())
        assignments = ", ".join(f"{column} = %({column})s" for column in APPOINTMENT_COLUMNS.split(", "))
        params = appointment_values(expected)
        params["appointment_id"] = appointment_id
        with connection() as db:
            require_patient(db, appointment.patient_id)
            check_overlap(db, appointment, appointment_id)
            cursor = db.execute(f"UPDATE appointments SET {assignments} WHERE id = %(appointment_id)s", params)
            if cursor.rowcount == 0:
                raise PatientNotFound
            row = db.execute("SELECT id, " + APPOINTMENT_COLUMNS + " FROM appointments WHERE id = %s",
                             (appointment_id,)).fetchone()
            return appointment_record(row)

    def delete_appointment(self, appointment_id: UUID) -> None:
        with connection() as db:
            cursor = db.execute("DELETE FROM appointments WHERE id = %s", (appointment_id,))
            if cursor.rowcount == 0:
                raise PatientNotFound


def create_store() -> PostgresAppointmentStore:
    return PostgresAppointmentStore()
