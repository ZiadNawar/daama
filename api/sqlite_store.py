import os
import sqlite3
from contextlib import contextmanager
from uuid import UUID

from patient_store import PatientConflict, PatientInput, PatientRecord, StoreUnavailable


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
                    age INTEGER CHECK (age BETWEEN 0 AND 130)
                )
            """)

    def ready(self) -> None:
        with self.connection() as db:
            db.execute("SELECT id FROM patients LIMIT 0")

    def list_patients(self) -> list[PatientRecord]:
        with self.connection() as db:
            rows = db.execute("SELECT id, name, email, phone, age FROM patients ORDER BY lower(name), id")
            return [PatientRecord(**{**dict(row), "id": UUID(row["id"])}) for row in rows]

    def register(self, patient_id: UUID, patient: PatientInput) -> PatientRecord:
        expected = PatientRecord(id=patient_id, **patient.model_dump())
        values = expected.model_dump()
        values["id"] = str(patient_id)
        with self.connection() as db:
            db.execute("""
                INSERT OR IGNORE INTO patients (id, name, email, phone, age)
                VALUES (:id, :name, :email, :phone, :age)
            """, values)
            row = db.execute("SELECT id, name, email, phone, age FROM patients WHERE id = ?",
                             (str(patient_id),)).fetchone()
            stored = PatientRecord(**{**dict(row), "id": patient_id})
            if stored != expected:
                raise PatientConflict
            return stored


def create_store() -> SqlitePatientStore:
    return SqlitePatientStore()
