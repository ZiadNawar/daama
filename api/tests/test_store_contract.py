"""Contract tests for PatientStore adapters.

Run against SQLite by default. Set DAAMA_TEST_STORE=postgres plus the PG*
connection variables to run the same contract against PostgreSQL.
"""

import os
import sys
import tempfile
import unittest
from uuid import UUID, uuid4

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from patient_store import PatientConflict, PatientInput, PatientStore


def make_store() -> PatientStore:
    if os.environ.get("DAAMA_TEST_STORE") == "postgres":
        from postgres_store import PostgresPatientStore

        return PostgresPatientStore()
    from sqlite_store import SqlitePatientStore

    return SqlitePatientStore(os.path.join(tempfile.mkdtemp(), "patients.sqlite3"))


def sample(name="Ada Lovelace", **overrides) -> PatientInput:
    values = {"name": name, "email": "ada@example.org", "phone": "+1 555 0100", "age": 36}
    values.update(overrides)
    return PatientInput(**values)


class PatientStoreContract(unittest.TestCase):
    def setUp(self):
        self.store = make_store()
        self.store.initialize()
        if os.environ.get("DAAMA_TEST_STORE") == "postgres":
            import psycopg

            with psycopg.connect(connect_timeout=3) as db:
                db.execute("DELETE FROM patients")

    def test_register_and_list(self):
        patient_id = uuid4()
        created = self.store.register(patient_id, sample())
        self.assertEqual(created.id, patient_id)
        self.assertEqual([p.id for p in self.store.list_patients()], [patient_id])

    def test_identical_retry_returns_existing_record(self):
        patient_id = uuid4()
        first = self.store.register(patient_id, sample())
        retry = self.store.register(patient_id, sample())
        self.assertEqual(first, retry)
        self.assertEqual(len(self.store.list_patients()), 1)

    def test_same_id_with_different_details_conflicts(self):
        patient_id = uuid4()
        self.store.register(patient_id, sample())
        with self.assertRaises(PatientConflict):
            self.store.register(patient_id, sample(name="Other Person"))

    def test_list_orders_by_name(self):
        self.store.register(uuid4(), sample(name="Zoe"))
        self.store.register(uuid4(), sample(name="amy"))
        self.assertEqual([p.name for p in self.store.list_patients()], ["amy", "Zoe"])

    def test_initialize_is_idempotent_and_ready(self):
        self.store.initialize()
        self.store.ready()

    def test_stored_id_is_the_caller_supplied_uuid(self):
        patient_id = UUID("12345678-1234-5678-1234-567812345678")
        created = self.store.register(patient_id, sample(email=None, phone=None, age=None))
        self.assertEqual(created.id, patient_id)
        self.assertIsNone(created.email)


if __name__ == "__main__":
    unittest.main()
