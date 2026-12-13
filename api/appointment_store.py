from datetime import datetime, timedelta
from typing import Literal, Protocol
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

AppointmentStatus = Literal["scheduled", "completed", "cancelled", "no-show"]
UUID_PATTERN = r"^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$"


class AppointmentInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, strict=True)

    @field_validator("date")
    @classmethod
    def check_date(cls, value: str) -> str:
        try:
            datetime.strptime(value, "%Y-%m-%d")
        except ValueError:
            raise ValueError(f"'{value}' is not a real calendar date") from None
        return value
    patient_id: str = Field(pattern=UUID_PATTERN)
    date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    time: str = Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    duration: int = Field(default=30, ge=5, le=480)
    type: str = Field(default="Other", min_length=1, max_length=80)
    status: AppointmentStatus = "scheduled"
    doctor_name: str = Field(default="", max_length=160)
    chair_number: int | None = Field(default=None, ge=1, le=50)
    notes: str | None = Field(default=None, max_length=2000)


class AppointmentRecord(AppointmentInput):
    id: UUID


class AppointmentConflict(Exception):
    """The ID is taken, or the time overlaps another appointment for the doctor or chair."""


def start_of(appointment: AppointmentInput) -> datetime:
    return datetime.strptime(f"{appointment.date}T{appointment.time}", "%Y-%m-%dT%H:%M")


def conflicts(candidate: AppointmentInput, others: list[AppointmentInput]) -> bool:
    """True when another active appointment overlaps for the same doctor or chair."""
    candidate_start = start_of(candidate)
    candidate_end = candidate_start + timedelta(minutes=candidate.duration)
    doctor = candidate.doctor_name.strip().lower()
    for other in others:
        if other.status == "cancelled":
            continue
        same_doctor = bool(doctor) and doctor == other.doctor_name.strip().lower()
        same_chair = candidate.chair_number is not None and candidate.chair_number == other.chair_number
        if not (same_doctor or same_chair):
            continue
        other_start = start_of(other)
        other_end = other_start + timedelta(minutes=other.duration)
        if candidate_start < other_end and other_start < candidate_end:
            return True
    return False


class AppointmentStore(Protocol):
    """Appointments for the one local practice. Adapters also implement PatientStore."""

    def list_appointments(self, from_date: str | None, to_date: str | None,
                          patient_id: str | None = None) -> list[AppointmentRecord]: ...
    def register_appointment(self, appointment_id: UUID, appointment: AppointmentInput) -> AppointmentRecord:
        """Create once. Identical retry returns the record; ID reuse or overlap raises AppointmentConflict."""
        ...
    def update_appointment(self, appointment_id: UUID, appointment: AppointmentInput) -> AppointmentRecord:
        """Replace an existing appointment. Raises PatientNotFound when absent."""
        ...
    def delete_appointment(self, appointment_id: UUID) -> None:
        """Delete an appointment. Raises PatientNotFound when absent."""
        ...
