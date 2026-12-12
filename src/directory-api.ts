import type { Patient } from "./types/patient";

export interface PatientRegistration {
  name: string;
  email: string | null;
  phone: string | null;
  age: number | null;
}

interface StoredPatient extends PatientRegistration {
  id: string;
}

function directoryPatient(row: StoredPatient): Patient {
  return {
    id: row.id,
    externalId: row.id,
    info: { name: row.name, age: row.age ?? undefined },
    contactDetails: { email: row.email ?? "", phone: row.phone ?? "" },
  };
}

function checkResponse(response: Response) {
  if (response.ok) return;
  if (response.status === 401) throw new Error("Sign in with the staff credentials for this practice.");
  if (response.status === 422) throw new Error("Check the name, email, phone and age, then try again.");
  if (response.status === 409) throw new Error("This registration was already saved with different details. Close the form and reload the directory.");
  throw new Error("The patient service is unavailable. Try again.");
}

export async function listPatients(signal: AbortSignal): Promise<Patient[]> {
  const response = await fetch("./api/patients", { signal, cache: "no-store" });
  checkResponse(response);
  const rows: StoredPatient[] = await response.json();
  return rows.map(directoryPatient);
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
