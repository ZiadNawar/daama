from datetime import date as calendar_date
from typing import Annotated, Any, Literal, Protocol
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


def valid_calendar_date(value: str) -> str:
    try:
        calendar_date.fromisoformat(value)
    except ValueError:
        raise ValueError(f"'{value}' is not a real calendar date") from None
    return value

Gender = Literal["male", "female"]
PatientStatus = Literal[
    "awaiting-diagnosis", "awaiting-treatment-plan", "in-treatment", "treatment-complete", "inactive"
]


class PatientInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, strict=True)

    @field_validator("date_of_birth")
    @classmethod
    def check_date_of_birth(cls, value: str | None) -> str | None:
        if value is None:
            return value
        valid_calendar_date(value)
        if calendar_date.fromisoformat(value) > calendar_date.today():
            raise ValueError("date_of_birth cannot be in the future")
        return value

    @model_validator(mode="after")
    def check_age_matches_date_of_birth(self):
        if self.date_of_birth and self.age is not None:
            born = calendar_date.fromisoformat(self.date_of_birth)
            today = calendar_date.today()
            computed = today.year - born.year - ((today.month, today.day) < (born.month, born.day))
            if computed != self.age:
                raise ValueError("age does not match date_of_birth")
        return self
    name: str = Field(min_length=1, max_length=160)
    email: str | None = Field(default=None, max_length=254, pattern=r"^[^\s@]+@[^\s@]+$")
    phone: str | None = Field(default=None, min_length=1, max_length=48)
    age: int | None = Field(default=None, ge=0, le=130)
    date_of_birth: str | None = Field(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    gender: Gender | None = None
    status: PatientStatus | None = None
    external_id: str | None = Field(default=None, min_length=1, max_length=64)
    address: str | None = Field(default=None, min_length=1, max_length=500)
    emergency_contact_name: str | None = Field(default=None, min_length=1, max_length=160)
    emergency_contact_phone: str | None = Field(default=None, min_length=1, max_length=48)
    emergency_contact_relationship: str | None = Field(default=None, min_length=1, max_length=80)
    insurance_provider: str | None = Field(default=None, min_length=1, max_length=160)
    insurance_policy_number: str | None = Field(default=None, min_length=1, max_length=80)


Str200 = Annotated[str, Field(max_length=200)]

DATE_FIELDS = {
    "date", "follow_up", "next_appointment", "last_updated",
    "created_at", "updated_at", "treatment_completed_at",
}


class ChartModel(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    @model_validator(mode="after")
    def check_date_fields(self):
        for field_name in DATE_FIELDS & self.model_fields_set.union(type(self).model_fields):
            value = getattr(self, field_name, None)
            if isinstance(value, str) and value:
                valid_calendar_date(value[:10])
        return self


class CustomAttribute(ChartModel):
    id: str = Field(default="", max_length=64)
    label: str = Field(default="", max_length=80)
    value: str = Field(default="", max_length=500)


class MedicalVisit(ChartModel):
    id: str = Field(default="", max_length=64)
    date: str = Field(default="", max_length=32)
    reason: str = Field(default="", max_length=500)
    treatment: str = Field(default="", max_length=500)
    notes: str = Field(default="", max_length=2000)
    prescription: str | None = Field(default=None, max_length=2000)
    doctor: str = Field(default="", max_length=160)
    follow_up: str | None = Field(default=None, max_length=32)


class Sextants(ChartModel):
    s1: str = Field(default="", max_length=40)
    s2: str = Field(default="", max_length=40)
    s3: str = Field(default="", max_length=40)
    s4: str = Field(default="", max_length=40)
    s5: str = Field(default="", max_length=40)
    s6: str = Field(default="", max_length=40)


class OralHealthRecord(ChartModel):
    id: str = Field(default="", max_length=64)
    date: str = Field(default="", max_length=32)
    provider: str = Field(default="", max_length=160)
    dpsi_index: str = Field(default="", max_length=40)
    sextants: Sextants = Field(default_factory=Sextants)
    picture_url: str | None = Field(default=None, max_length=2000)


class OrthodonticRecord(ChartModel):
    id: str = Field(default="", max_length=64)
    date: str = Field(default="", max_length=32)
    sob: str = Field(default="", max_length=80)
    vob: str = Field(default="", max_length=80)
    skeletal_class: str = Field(default="", max_length=80)
    dental_occlusion_l: str = Field(default="", max_length=80)
    dental_occlusion_r: str = Field(default="", max_length=80)
    cuspid_occlusion_l: str = Field(default="", max_length=80)
    cuspid_occlusion_r: str = Field(default="", max_length=80)
    crowding: str = Field(default="", max_length=80)
    spacing: str = Field(default="", max_length=80)
    compression: str = Field(default="", max_length=80)
    space_problem: str = Field(default="", max_length=80)
    crossbite: str = Field(default="", max_length=80)
    sissorbite: str = Field(default="", max_length=80)
    habits: str = Field(default="", max_length=500)
    treatment_plan: str = Field(default="", max_length=2000)
    treatment_complete: bool = False
    treatment_completed_at: str | None = Field(default=None, max_length=32)


class MedicalHistory(ChartModel):
    allergies: list[Str200] = Field(default_factory=list, max_length=100)
    medications: list[Str200] = Field(default_factory=list, max_length=100)
    conditions: list[Str200] = Field(default_factory=list, max_length=100)
    surgeries: list[Str200] = Field(default_factory=list, max_length=100)
    custom_attributes: list[CustomAttribute] = Field(default_factory=list, max_length=50)
    medical_visits: list[MedicalVisit] = Field(default_factory=list, max_length=100)
    oral_health_records: list[OralHealthRecord] = Field(default_factory=list, max_length=100)
    orthodontic_records: list[OrthodonticRecord] = Field(default_factory=list, max_length=100)


class Vitals(ChartModel):
    height: str = Field(default="", max_length=40)
    weight: str = Field(default="", max_length=40)
    blood_pressure: str = Field(default="", max_length=40)
    heart_rate: str = Field(default="", max_length=40)
    temperature: str = Field(default="", max_length=40)
    last_updated: str = Field(default="", max_length=32)


class VisitHistoryEntry(ChartModel):
    id: str = Field(default="", max_length=64)
    date: str = Field(default="", max_length=32)
    doctor: str = Field(default="", max_length=160)
    diagnosis: str = Field(default="", max_length=1000)
    clinical_notes: str = Field(default="", max_length=5000)
    next_appointment: str = Field(default="", max_length=32)
    appointment_id: str | None = Field(default=None, max_length=64)


class ConversationEntry(ChartModel):
    timestamp: str = Field(default="", max_length=32)
    speaker: Literal["patient", "doctor"] = "patient"
    message: str = Field(default="", max_length=5000)


class CallHistoryEntry(ChartModel):
    id: str = Field(default="", max_length=64)
    date: str = Field(default="", max_length=32)
    duration: int = Field(default=0, ge=0)
    type: Literal["incoming", "outgoing"] = "incoming"
    notes: str = Field(default="", max_length=2000)
    conversation: list[ConversationEntry] = Field(default_factory=list, max_length=200)


class DocumentRecord(ChartModel):
    """Document metadata; files themselves are stored by the API service."""
    id: str = Field(default="", max_length=64)

    @field_validator("url")
    @classmethod
    def check_url(cls, value: str) -> str:
        if value and not value.startswith(("http://", "https://", "/api/documents/")):
            raise ValueError("url must be an http(s) link or a stored document path")
        return value
    name: str = Field(default="", max_length=300)
    url: str = Field(default="", max_length=2000)
    type: str = Field(default="", max_length=80)
    size: int = Field(default=0, ge=0)
    date: str = Field(default="", max_length=32)
    uploaded_by: str = Field(default="", max_length=160)
    uploaded_by_name: str = Field(default="", max_length=160)
    comments: str = Field(default="", max_length=2000)
    created_at: str = Field(default="", max_length=32)
    updated_at: str = Field(default="", max_length=32)


class MediaRecord(ChartModel):
    """Media metadata only; Daama stores no image files."""
    id: str | None = Field(default=None, max_length=64)
    date: str = Field(default="", max_length=32)
    doctor_comment: str = Field(default="", max_length=1000)
    images: list[str] = Field(default_factory=list, max_length=50)


class PatientChartData(ChartModel):
    """The full patient chart data, as stored locally. Empty sections mean none recorded."""
    medical_history: MedicalHistory = Field(default_factory=MedicalHistory)
    medical_visit_history: list[VisitHistoryEntry] = Field(default_factory=list, max_length=200)
    vitals: Vitals = Field(default_factory=Vitals)
    call_history: list[CallHistoryEntry] = Field(default_factory=list, max_length=200)
    documents: list[DocumentRecord] = Field(default_factory=list, max_length=200)
    media: list[MediaRecord] = Field(default_factory=list, max_length=200)
    custom_table_data: dict[str, list[Any]] = Field(default_factory=dict)


class PatientRegistration(PatientInput):
    chart: PatientChartData = Field(default_factory=PatientChartData)


class PatientRecord(PatientRegistration):
    id: UUID


class PatientSummary(PatientInput):
    """List-view shape: identity/contact fields only, no chart payload."""
    id: UUID


class PatientConflict(Exception):
    """The ID already belongs to a different registration."""


class PatientNotFound(Exception):
    """No patient exists with this ID."""


class StoreUnavailable(Exception):
    """The adapter could not complete its operation."""


class PatientStore(Protocol):
    """One installation owns one practice. Operations are safe across concurrent requests."""

    def initialize(self) -> None: ...
    def ready(self) -> None: ...
    def list_patients(self) -> list[PatientRecord]: ...
    def get(self, patient_id: UUID) -> PatientRecord:
        """Fetch one full record (including chart). Raises PatientNotFound when absent."""
        ...
    def register(self, patient_id: UUID, patient: PatientRegistration) -> PatientRecord:
        """Create once. An identical retry returns the record; different input raises PatientConflict."""
        ...
    def update(self, patient_id: UUID, patient: PatientRegistration) -> PatientRecord:
        """Replace an existing record. Raises PatientNotFound when absent."""
        ...
    def delete(self, patient_id: UUID) -> None:
        """Delete a patient and their appointments. Raises PatientNotFound when absent."""
        ...
