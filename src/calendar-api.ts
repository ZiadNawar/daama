import type { Appointment, CreateAppointmentInput } from "./types/appointment";

interface StoredAppointment {
  id: string;
  patient_id: string;
  date: string;
  time: string;
  duration: number;
  type: string;
  status: Appointment["status"];
  doctor_name: string;
  chair_number: number | null;
  notes: string | null;
}

function appointment(row: StoredAppointment): Appointment {
  return {
    id: row.id,
    patientId: row.patient_id,
    date: row.date,
    time: row.time,
    duration: row.duration,
    type: row.type,
    status: row.status,
    doctorName: row.doctor_name,
    chairNumber: row.chair_number ?? undefined,
    notes: row.notes ?? undefined,
  };
}

function payload(appointmentInput: CreateAppointmentInput) {
  return {
    patient_id: appointmentInput.patientId,
    date: appointmentInput.date,
    time: appointmentInput.time,
    duration: appointmentInput.duration,
    type: appointmentInput.type,
    status: appointmentInput.status,
    doctor_name: appointmentInput.doctorName ?? "",
    chair_number: appointmentInput.chairNumber ?? null,
    notes: appointmentInput.notes || null,
  };
}

function checkResponse(response: Response) {
  if (response.ok) return;
  if (response.status === 401) throw new Error("Sign in with the staff credentials for this practice.");
  if (response.status === 404) throw new Error("Patient or appointment not found. Reload and try again.");
  if (response.status === 409) throw new Error("This time conflicts with an existing appointment for the same doctor or chair.");
  if (response.status === 422) throw new Error("Check the appointment fields, then try again.");
  throw new Error("The patient service is unavailable. Try again.");
}

export async function listAppointments(
  filter: { fromDate?: string; toDate?: string; patientId?: string } = {},
  signal?: AbortSignal,
): Promise<Appointment[]> {
  const params = new URLSearchParams();
  if (filter.fromDate) params.set("from_date", filter.fromDate);
  if (filter.toDate) params.set("to_date", filter.toDate);
  if (filter.patientId) params.set("patient_id", filter.patientId);
  const suffix = params.toString() ? `?${params.toString()}` : "";
  const response = await fetch("./api/appointments" + suffix, { signal, cache: "no-store" });
  checkResponse(response);
  const rows: StoredAppointment[] = await response.json();
  return rows.map(appointment);
}

export async function createAppointment(id: string, input: CreateAppointmentInput): Promise<Appointment> {
  const response = await fetch("./api/appointments/" + id, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload(input)),
  });
  checkResponse(response);
  return appointment(await response.json());
}

export async function updateAppointment(id: string, input: CreateAppointmentInput): Promise<Appointment> {
  const response = await fetch("./api/appointments/" + id, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload(input)),
  });
  checkResponse(response);
  return appointment(await response.json());
}

export async function deleteAppointment(id: string): Promise<void> {
  const response = await fetch("./api/appointments/" + id, { method: "DELETE" });
  checkResponse(response);
}
