import json
import os
import sqlite3
from contextlib import contextmanager
from uuid import UUID

from patient_store import (
    PatientConflict, PatientNotFound, PatientRegistration, PatientRecord, StoreUnavailable,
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
        try:
            db = sqlite3.connect(self.path, timeout=5)
            db.row_factory = sqlite3.Row
            db.execute("PRAGMA busy_timeout = 5000")
            yield db
            db.commit()
        except sqlite3.Error:
            raise StoreUnavailable from None
        finally:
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

    def ready(self) -> None:
        with self.connection() as db:
            db.execute("SELECT id FROM patients LIMIT 0")

    def list_patients(self) -> list[PatientRecord]:
        with self.connection() as db:
            rows = db.execute(f"SELECT id, {COLUMNS} FROM patients ORDER BY lower(name), id")
            return [record(row) for row in rows]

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


def create_store() -> SqlitePatientStore:
    return SqlitePatientStore()
