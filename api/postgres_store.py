from contextlib import contextmanager
from uuid import UUID

import psycopg
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb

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

    def ready(self) -> None:
        with connection() as db:
            db.execute("SELECT id FROM patients LIMIT 0")

    def list_patients(self) -> list[PatientRecord]:
        with connection() as db:
            rows = db.execute(f"SELECT id, {COLUMNS} FROM patients ORDER BY lower(name), id")
            return [PatientRecord(**row) for row in rows]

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


def create_store() -> PostgresPatientStore:
    return PostgresPatientStore()
