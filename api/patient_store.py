from typing import Protocol
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class PatientInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, strict=True)
    name: str = Field(min_length=1, max_length=160)
    email: str | None = Field(default=None, max_length=254, pattern=r"^[^\s@]+@[^\s@]+$")
    phone: str | None = Field(default=None, min_length=1, max_length=48)
    age: int | None = Field(default=None, ge=0, le=130)


class PatientRecord(PatientInput):
    id: UUID


class PatientConflict(Exception):
    """The ID already belongs to a different registration."""


class StoreUnavailable(Exception):
    """The adapter could not complete its operation."""


class PatientStore(Protocol):
    """One installation owns one practice. Operations are safe across concurrent requests."""

    def initialize(self) -> None: ...
    def ready(self) -> None: ...
    def list_patients(self) -> list[PatientRecord]: ...
    def register(self, patient_id: UUID, patient: PatientInput) -> PatientRecord:
        """Create once. An identical retry returns the record; different input raises PatientConflict."""
        ...
