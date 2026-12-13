import hashlib
import os
import secrets
from contextlib import asynccontextmanager
from importlib import import_module
from typing import Annotated
from uuid import UUID

from fastapi import Depends, FastAPI, HTTPException, Query, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.security import HTTPBasic, HTTPBasicCredentials

from appointment_store import AppointmentConflict, AppointmentInput, AppointmentRecord
from patient_store import (
    PatientConflict, PatientNotFound, PatientRecord, PatientRegistration, StoreUnavailable,
)


def digest(value: str) -> bytes:
    return hashlib.sha256(value.encode("utf-8")).digest()


@asynccontextmanager
async def lifespan(app: FastAPI):
    user = os.environ.get("DAAMA_STAFF_USER", "admin")
    password = os.environ.get("DAAMA_STAFF_PASSWORD", "")
    if not user or ":" in user or not user.isascii() or not password.isascii() or len(password) < 16:
        raise RuntimeError("Set an ASCII staff username and a staff password of at least 16 ASCII characters.")
    app.state.user = digest(user)
    app.state.password = digest(password)
    module, factory = os.environ.get("DAAMA_STORE_FACTORY", "postgres_store:create_store").split(":", 1)
    store = getattr(import_module(module), factory)()
    store.initialize()
    app.state.store = store
    yield


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)
basic = HTTPBasic(realm="Daama")


def staff(request: Request, credentials: Annotated[HTTPBasicCredentials, Depends(basic)]):
    valid_user = secrets.compare_digest(digest(credentials.username), request.app.state.user)
    valid_password = secrets.compare_digest(digest(credentials.password), request.app.state.password)
    if not (valid_user and valid_password):
        raise HTTPException(401, "Sign in to Daama.", headers={"WWW-Authenticate": 'Basic realm="Daama"'})


@app.middleware("http")
async def private_responses(request: Request, call_next):
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-store"
    return response


@app.exception_handler(StoreUnavailable)
async def unavailable(_request: Request, _exc: StoreUnavailable):
    return JSONResponse({"detail": "Patient storage is unavailable."}, status_code=503)


@app.exception_handler(RequestValidationError)
async def invalid_input(_request: Request, _exc: RequestValidationError):
    return JSONResponse({"detail": "Check the patient ID and registration fields."}, status_code=422)


@app.get("/health", status_code=204)
def health(request: Request):
    request.app.state.store.ready()
    return Response(status_code=204)


@app.get("/api/patients", dependencies=[Depends(staff)])
def list_patients(request: Request) -> list[PatientRecord]:
    return request.app.state.store.list_patients()


def require_json(request: Request) -> None:
    if request.headers.get("sec-fetch-site") == "cross-site":
        raise HTTPException(403, "Use the practice site to register patients.")
    if request.headers.get("content-type", "").split(";")[0].strip().lower() != "application/json":
        raise HTTPException(415, "Send application/json.")


@app.put("/api/patients/{patient_id}", dependencies=[Depends(staff)])
def register(patient_id: UUID, patient: PatientRegistration, request: Request) -> PatientRecord:
    require_json(request)
    try:
        return request.app.state.store.register(patient_id, patient)
    except PatientConflict:
        raise HTTPException(409, "This ID is already registered.") from None


@app.patch("/api/patients/{patient_id}", dependencies=[Depends(staff)])
def update(patient_id: UUID, patient: PatientRegistration, request: Request) -> PatientRecord:
    require_json(request)
    try:
        return request.app.state.store.update(patient_id, patient)
    except PatientNotFound:
        raise HTTPException(404, "Patient not found.") from None


@app.delete("/api/patients/{patient_id}", dependencies=[Depends(staff)], status_code=204)
def delete_patient(patient_id: UUID, request: Request):
    try:
        request.app.state.store.delete(patient_id)
    except PatientNotFound:
        raise HTTPException(404, "Patient not found.") from None
    return Response(status_code=204)


@app.get("/api/appointments", dependencies=[Depends(staff)])
def list_appointments(
    request: Request,
    from_date: Annotated[str | None, Query(pattern=r"^\d{4}-\d{2}-\d{2}$")] = None,
    to_date: Annotated[str | None, Query(pattern=r"^\d{4}-\d{2}-\d{2}$")] = None,
) -> list[AppointmentRecord]:
    return request.app.state.store.list_appointments(from_date, to_date)


@app.put("/api/appointments/{appointment_id}", dependencies=[Depends(staff)])
def register_appointment(appointment_id: UUID, appointment: AppointmentInput, request: Request) -> AppointmentRecord:
    require_json(request)
    try:
        return request.app.state.store.register_appointment(appointment_id, appointment)
    except PatientNotFound:
        raise HTTPException(404, "Patient not found.") from None
    except AppointmentConflict:
        raise HTTPException(409, "This ID or time conflicts with an existing appointment.") from None


@app.patch("/api/appointments/{appointment_id}", dependencies=[Depends(staff)])
def update_appointment(appointment_id: UUID, appointment: AppointmentInput, request: Request) -> AppointmentRecord:
    require_json(request)
    try:
        return request.app.state.store.update_appointment(appointment_id, appointment)
    except PatientNotFound:
        raise HTTPException(404, "Patient or appointment not found.") from None
    except AppointmentConflict:
        raise HTTPException(409, "This time conflicts with an existing appointment.") from None


@app.delete("/api/appointments/{appointment_id}", dependencies=[Depends(staff)], status_code=204)
def delete_appointment(appointment_id: UUID, request: Request):
    try:
        request.app.state.store.delete_appointment(appointment_id)
    except PatientNotFound:
        raise HTTPException(404, "Appointment not found.") from None
    return Response(status_code=204)
