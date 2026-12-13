import { useEffect, useRef, useState, type FormEvent } from "react";
import { chartFromPatient, registerPatient, updatePatient, type PatientRegistration } from "./directory-api";
import { Button } from "@/components/ui/primitives/button";
import { Input } from "@/components/ui/inputs/input";
import { Textarea } from "@/components/ui/inputs/textarea";
import { PATIENT_STATUS_CONFIG, type MedicalVisitHistory, type Patient, type PatientStatus } from "./types/patient";

export type PatientEditSection =
  | "personal" | "contact" | "insurance" | "medical" | "vitals" | "visits" | "full";

const SECTION_TITLES: Record<Exclude<PatientEditSection, "full">, string> = {
  personal: "Personal information",
  contact: "Contact details",
  insurance: "Insurance",
  medical: "Medical history",
  vitals: "Vitals",
  visits: "Visit history",
};

function ageFromDateOfBirth(dateOfBirth: string): number | null {
  const born = new Date(`${dateOfBirth}T00:00:00`);
  if (Number.isNaN(born.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - born.getFullYear();
  if (today < new Date(today.getFullYear(), born.getMonth(), born.getDate())) age -= 1;
  return age >= 0 && age <= 130 ? age : null;
}

function parseList(form: FormData, key: string): string[] {
  return String(form.get(key) ?? "").split(/[\n,]+/).map(item => item.trim()).filter(Boolean);
}

const emptyVisit = (): MedicalVisitHistory => ({
  id: crypto.randomUUID(), date: "", doctor: "", diagnosis: "", clinicalNotes: "", nextAppointment: "",
});

/** Current values of an existing patient, used for sections the edit does not show. */
function existingRegistration(patient: Patient): PatientRegistration {
  return {
    name: patient.info.name,
    email: patient.contactDetails.email || null,
    phone: patient.contactDetails.phone || null,
    age: patient.info.age ?? null,
    date_of_birth: patient.info.dateOfBirth || null,
    gender: (patient.info.gender as PatientRegistration["gender"]) ?? null,
    status: patient.status ?? null,
    external_id: patient.externalId && patient.externalId !== patient.id ? patient.externalId : null,
    address: patient.contactDetails.address || null,
    emergency_contact_name: patient.emergencyContact?.name || null,
    emergency_contact_phone: patient.emergencyContact?.phone || null,
    emergency_contact_relationship: patient.emergencyContact?.relationship || null,
    insurance_provider: patient.insurance?.provider || null,
    insurance_policy_number: patient.insurance?.policyNumber || null,
    chart: chartFromPatient(patient),
  };
}

/**
 * Add/edit patient form. New patients show every section; edits opened
 * from a chart card show only that card's fields (the rest is carried
 * over unchanged), so each edit matches the screen it was opened from.
 */
export function PatientForm({ patient, section = "full", onClose, onSaved }: {
  patient?: Patient;
  section?: PatientEditSection;
  onClose: () => void;
  onSaved: (patient: Patient) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [id] = useState(() => patient?.id ?? crypto.randomUUID());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState(patient?.info.dateOfBirth ?? "");
  const [visits, setVisits] = useState<MedicalVisitHistory[]>(patient?.medicalVisitHistory ?? []);
  const derivedAge = dateOfBirth ? ageFromDateOfBirth(dateOfBirth) : null;
  const editing = Boolean(patient);
  const activeSection: PatientEditSection = editing ? section : "full";
  const show = (name: Exclude<PatientEditSection, "full">) => activeSection === "full" || activeSection === name;

  useEffect(() => { dialog.current?.showModal(); }, []);

  function setVisit(index: number, field: keyof MedicalVisitHistory, value: string) {
    setVisits(current => current.map((visit, i) => i === index ? { ...visit, [field]: value } : visit));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? "").trim();
    const optional = (key: string) => value(key) || null;
    const registration: PatientRegistration = patient ? existingRegistration(patient) : {
      name: "", email: null, phone: null, age: null, date_of_birth: null, gender: null,
      status: null, external_id: null, address: null, emergency_contact_name: null,
      emergency_contact_phone: null, emergency_contact_relationship: null,
      insurance_provider: null, insurance_policy_number: null, chart: {},
    };
    const chart = registration.chart;

    if (show("personal")) {
      registration.name = value("name");
      registration.date_of_birth = optional("date_of_birth");
      registration.age = derivedAge ?? (value("age") ? Number(value("age")) : null);
      registration.gender = (value("gender") || null) as PatientRegistration["gender"];
      registration.status = (value("status") || null) as PatientStatus | null;
      registration.external_id = optional("external_id");
    }
    if (show("contact")) {
      registration.email = optional("email");
      registration.phone = optional("phone");
      registration.address = optional("address");
      registration.emergency_contact_name = optional("emergency_contact_name");
      registration.emergency_contact_phone = optional("emergency_contact_phone");
      registration.emergency_contact_relationship = optional("emergency_contact_relationship");
    }
    if (show("insurance")) {
      registration.insurance_provider = optional("insurance_provider");
      registration.insurance_policy_number = optional("insurance_policy_number");
    }
    if (show("medical")) {
      chart.medical_history = {
        ...((chart.medical_history as Record<string, unknown> | undefined) ?? {}),
        allergies: parseList(form, "allergies"),
        medications: parseList(form, "medications"),
        conditions: parseList(form, "conditions"),
        surgeries: parseList(form, "surgeries"),
      };
    }
    if (show("vitals")) {
      chart.vitals = {
        height: value("vit_height"), weight: value("vit_weight"),
        blood_pressure: value("vit_blood_pressure"), heart_rate: value("vit_heart_rate"),
        temperature: value("vit_temperature"),
        last_updated: patient?.vitals?.lastUpdated
          || (value("vit_height") || value("vit_weight") || value("vit_blood_pressure")
            || value("vit_heart_rate") || value("vit_temperature")
            ? new Date().toISOString().slice(0, 10) : ""),
      };
    }
    if (show("visits")) {
      chart.medical_visit_history = visits.map(visit => ({
        id: visit.id, date: visit.date, doctor: visit.doctor, diagnosis: visit.diagnosis,
        clinical_notes: visit.clinicalNotes, next_appointment: visit.nextAppointment,
        appointment_id: visit.appointmentId ?? null,
      }));
    }

    setSaving(true);
    setError("");
    try {
      const saved = editing ? await updatePatient(id, registration) : await registerPatient(id, registration);
      onSaved(saved);
    } catch (reason) {
      setError(reason instanceof TypeError ? "Connection interrupted. Retry to confirm this registration."
        : reason instanceof Error ? reason.message : "Could not save the patient.");
      setSaving(false);
    }
  }

  const info = patient?.info;
  const contact = patient?.contactDetails;
  const emergency = patient?.emergencyContact;
  const insurance = patient?.insurance;
  const history = patient?.medicalHistory;
  const vitals = patient?.vitals;
  const title = !editing ? "Add patient"
    : activeSection === "full" ? "Edit patient" : `Edit ${SECTION_TITLES[activeSection]}`;

  return (
    <dialog ref={dialog} onClose={onClose} onCancel={event => { if (saving) event.preventDefault(); }}
      onClick={event => { if (event.target === dialog.current && !saving) dialog.current?.close(); }}
      aria-labelledby="registration-title">
      <h2 id="registration-title" className="text-lg font-semibold">{title}</h2>
      <form className="registration" onSubmit={submit} autoComplete="off">
        {show("personal") && (
        <fieldset>
          <legend>Personal information</legend>
          <label>Full name<Input name="name" required maxLength={160} autoFocus defaultValue={info?.name ?? ""} /></label>
          <label>Date of birth (optional)<Input type="date" name="date_of_birth" value={dateOfBirth}
            onChange={event => setDateOfBirth(event.target.value)} /></label>
          {derivedAge !== null
            ? <label>Age<Input name="age" value={derivedAge} readOnly /></label>
            : <label>Age (optional)<Input type="number" name="age" min="0" max="130" step="1" defaultValue={info?.age ?? ""} /></label>}
          <label>Gender (optional)
            <select name="gender" defaultValue={info?.gender ?? ""}>
              <option value="">Not recorded</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </label>
          <label>Status (optional)
            <select name="status" defaultValue={patient?.status ?? ""}>
              <option value="">Not recorded</option>
              {Object.entries(PATIENT_STATUS_CONFIG).map(([value, { label }]) =>
                <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>External ID (optional)<Input name="external_id" maxLength={64} placeholder="e.g. EXT-12345"
            defaultValue={patient && patient.externalId !== patient.id ? patient.externalId : ""} /></label>
        </fieldset>
        )}
        {show("contact") && (
        <fieldset>
          <legend>Contact details</legend>
          <label>Email (optional)<Input type="email" name="email" maxLength={254} defaultValue={contact?.email ?? ""} /></label>
          <label>Phone (optional)<Input type="tel" name="phone" maxLength={48} defaultValue={contact?.phone ?? ""} /></label>
          <label>Address (optional)<Textarea name="address" maxLength={500} rows={2} defaultValue={contact?.address ?? ""} /></label>
        </fieldset>
        )}
        {show("contact") && (
        <fieldset>
          <legend>Emergency contact (optional)</legend>
          <label>Name<Input name="emergency_contact_name" maxLength={160} defaultValue={emergency?.name ?? ""} /></label>
          <label>Phone<Input name="emergency_contact_phone" maxLength={48} defaultValue={emergency?.phone ?? ""} /></label>
          <label>Relationship<Input name="emergency_contact_relationship" maxLength={80} placeholder="e.g. Spouse, Parent" defaultValue={emergency?.relationship ?? ""} /></label>
        </fieldset>
        )}
        {show("insurance") && (
        <fieldset>
          <legend>Insurance (optional)</legend>
          <label>Provider<Input name="insurance_provider" maxLength={160} defaultValue={insurance?.provider ?? ""} /></label>
          <label>Policy number<Input name="insurance_policy_number" maxLength={80} defaultValue={insurance?.policyNumber ?? ""} /></label>
        </fieldset>
        )}
        {show("medical") && (
        <fieldset>
          <legend>Medical history (optional)</legend>
          <label>Allergies<Textarea name="allergies" rows={2} placeholder="One per line" defaultValue={(history?.allergies ?? []).join("\n")} /></label>
          <label>Medications<Textarea name="medications" rows={2} placeholder="One per line" defaultValue={(history?.medications ?? []).join("\n")} /></label>
          <label>Conditions<Textarea name="conditions" rows={2} placeholder="One per line" defaultValue={(history?.conditions ?? []).join("\n")} /></label>
          <label>Surgeries<Textarea name="surgeries" rows={2} placeholder="One per line" defaultValue={(history?.surgeries ?? []).join("\n")} /></label>
        </fieldset>
        )}
        {show("vitals") && (
        <fieldset>
          <legend>Vitals (optional)</legend>
          <label>Height<Input name="vit_height" maxLength={40} defaultValue={vitals?.height ?? ""} /></label>
          <label>Weight<Input name="vit_weight" maxLength={40} defaultValue={vitals?.weight ?? ""} /></label>
          <label>Blood pressure<Input name="vit_blood_pressure" maxLength={40} defaultValue={vitals?.bloodPressure ?? ""} /></label>
          <label>Heart rate<Input name="vit_heart_rate" maxLength={40} defaultValue={vitals?.heartRate ?? ""} /></label>
          <label>Temperature<Input name="vit_temperature" maxLength={40} defaultValue={vitals?.temperature ?? ""} /></label>
        </fieldset>
        )}
        {show("visits") && (
        <fieldset>
          <legend>Visit history</legend>
          {visits.map((visit, index) => (
            <div className="visit-entry" key={visit.id}>
              <label>Visit date<Input type="date" value={visit.date} onChange={e => setVisit(index, "date", e.target.value)} /></label>
              <label>Doctor<Input value={visit.doctor} maxLength={160} onChange={e => setVisit(index, "doctor", e.target.value)} /></label>
              <label>Diagnosis<Input value={visit.diagnosis} maxLength={1000} onChange={e => setVisit(index, "diagnosis", e.target.value)} /></label>
              <label>Clinical notes<Textarea rows={2} value={visit.clinicalNotes} maxLength={5000} onChange={e => setVisit(index, "clinicalNotes", e.target.value)} /></label>
              <label>Next appointment<Input type="date" value={visit.nextAppointment} onChange={e => setVisit(index, "nextAppointment", e.target.value)} /></label>
              <Button type="button" variant="outline" size="sm" onClick={() => setVisits(current => current.filter((_, i) => i !== index))}>
                Remove visit
              </Button>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={() => setVisits(current => [...current, emptyVisit()])}>
            Add visit
          </Button>
        </fieldset>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="form-actions">
          <Button type="button" variant="outline" size="sm" disabled={saving} onClick={() => dialog.current?.close()}>Cancel</Button>
          <Button type="submit" size="sm" disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Save patient"}</Button>
        </div>
      </form>
    </dialog>
  );
}
