from contextlib import contextmanager
from uuid import UUID

import psycopg
from psycopg.rows import dict_row

from patient_store import PatientConflict, PatientInput, PatientRecord, StoreUnavailable


@contextmanager
def connection():
    try:
        with psycopg.connect(connect_timeout=3, row_factory=dict_row) as db:
            yield db
    except psycopg.Error:
        raise StoreUnavailable from None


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
                    age integer CHECK (age BETWEEN 0 AND 130)
                )
            """)

    def ready(self) -> None:
        with connection() as db:
            db.execute("SELECT id FROM patients LIMIT 0")

    def list_patients(self) -> list[PatientRecord]:
        with connection() as db:
            rows = db.execute("SELECT id, name, email, phone, age FROM patients ORDER BY lower(name), id")
            return [PatientRecord(**row) for row in rows]

    def register(self, patient_id: UUID, patient: PatientInput) -> PatientRecord:
        expected = PatientRecord(id=patient_id, **patient.model_dump())
        with connection() as db:
            db.execute("""
                INSERT INTO patients (id, name, email, phone, age)
                VALUES (%(id)s, %(name)s, %(email)s, %(phone)s, %(age)s)
                ON CONFLICT (id) DO NOTHING
            """, expected.model_dump())
            row = db.execute("SELECT id, name, email, phone, age FROM patients WHERE id = %s",
                             (patient_id,)).fetchone()
            stored = PatientRecord(**row)
            if stored != expected:
                raise PatientConflict
            return stored


def create_store() -> PostgresPatientStore:
    return PostgresPatientStore()
