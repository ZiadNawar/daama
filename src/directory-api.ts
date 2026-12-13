import type { Patient, PatientStatus } from "./types/patient";

export interface PatientRegistration {
  name: string;
  email: string | null;
  phone: string | null;
  age: number | null;
  date_of_birth: string | null;
  gender: "male" | "female" | null;
  status: PatientStatus | null;
  external_id: string | null;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  emergency_contact_relationship: string | null;
  insurance_provider: string | null;
  insurance_policy_number: string | null;
  chart: Record<string, unknown>;
}

interface StoredPatient extends Omit<PatientRegistration, "chart"> {
  id: string;
  chart?: Record<string, unknown>;
}

function camelize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(camelize);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [
      key.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase()),
      camelize(entry),
    ]));
  }
  return value;
}

function snakify(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(snakify);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [
      key.replace(/([A-Z])/g, "_$1").toLowerCase(),
      snakify(entry),
    ]));
  }
  return value;
}

/** Chart sections of a patient in the API's snake_case shape. */
export function chartFromPatient(patient: Patient): Record<string, unknown> {
  const sections = {
    medicalHistory: patient.medicalHistory,
    medicalVisitHistory: patient.medicalVisitHistory,
    vitals: patient.vitals,
    callHistory: patient.callHistory,
    documents: patient.documents,
    media: patient.media,
  };
  return snakify(sections) as Record<string, unknown>;
}

function directoryPatient(row: StoredPatient): Patient {
  const emergency = row.emergency_contact_name || row.emergency_contact_phone || row.emergency_contact_relationship;
  const insurance = row.insurance_provider || row.insurance_policy_number;
  const chart = camelize(row.chart ?? {}) as Patient;
  return {
    id: row.id,
    externalId: row.external_id ?? row.id,
    info: {
      name: row.name,
      age: row.age ?? undefined,
      dateOfBirth: row.date_of_birth ?? undefined,
      gender: row.gender ?? undefined,
    },
    contactDetails: { email: row.email ?? "", phone: row.phone ?? "", address: row.address ?? "" },
    status: row.status ?? undefined,
    emergencyContact: emergency ? {
      name: row.emergency_contact_name ?? "",
      phone: row.emergency_contact_phone ?? "",
      relationship: row.emergency_contact_relationship ?? "",
    } : undefined,
    insurance: insurance ? {
      provider: row.insurance_provider ?? "",
      policyNumber: row.insurance_policy_number ?? "",
    } : undefined,
    medicalHistory: chart.medicalHistory,
    medicalVisitHistory: chart.medicalVisitHistory,
    vitals: chart.vitals,
    callHistory: chart.callHistory,
    documents: chart.documents,
    media: chart.media,
  };
}

function checkResponse(response: Response) {
  if (response.ok) return;
  if (response.status === 401) throw new Error("Sign in with the staff credentials for this practice.");
  if (response.status === 404) throw new Error("This patient no longer exists. Reload the directory.");
  if (response.status === 422) throw new Error("Check the patient fields, then try again.");
  if (response.status === 413) throw new Error("That document is larger than 10 MB.");
  if (response.status === 409) throw new Error("This registration was already saved with different details. Close the form and reload the directory.");
  throw new Error("The patient service is unavailable. Try again.");
}

export async function listPatients(signal: AbortSignal): Promise<Patient[]> {
  const response = await fetch("./api/patients", { signal, cache: "no-store" });
  checkResponse(response);
  const rows: StoredPatient[] = await response.json();
  return rows.map(directoryPatient);
}

/** Full record including chart, fetched when a patient is opened. */
export async function getPatient(id: string, signal?: AbortSignal): Promise<Patient> {
  const response = await fetch("./api/patients/" + id, { signal, cache: "no-store" });
  checkResponse(response);
  return directoryPatient(await response.json());
}

export async function registerPatient(id: string, registration: PatientRegistration): Promise<Patient> {
  const response = await fetch("./api/patients/" + id, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(registration),
  });
  checkResponse(response);
  return directoryPatient(await response.json());
}

export interface UploadedDocument {
  id: string;
  name: string;
  type: string;
  size: number;
  url: string;
}

export async function uploadDocumentFile(patientId: string, file: File): Promise<UploadedDocument> {
  const form = new FormData();
  form.append("patient_id", patientId);
  form.append("file", file);
  const response = await fetch("./api/documents/upload", { method: "POST", body: form });
  checkResponse(response);
  return response.json();
}

/** Best-effort removal of a locally stored file behind a document URL. */
export async function deleteStoredDocument(url: string | undefined): Promise<void> {
  const match = url && /^\/api\/documents\/([\w-]+)$/.exec(url);
  if (!match) return;
  const response = await fetch("./api/documents/" + match[1], { method: "DELETE" });
  if (response.ok || response.status === 404) return;
  checkResponse(response);
}

export async function deletePatient(id: string): Promise<void> {
  const response = await fetch("./api/patients/" + id, { method: "DELETE" });
  checkResponse(response);
}

export async function updatePatient(id: string, registration: PatientRegistration): Promise<Patient> {
  const response = await fetch("./api/patients/" + id, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(registration),
  });
  checkResponse(response);
  return directoryPatient(await response.json());
}
