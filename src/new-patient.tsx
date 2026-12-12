import { useEffect, useRef, useState, type FormEvent } from "react";
import { chartFromPatient, registerPatient, updatePatient } from "./directory-api";
import { PATIENT_STATUS_CONFIG, type MedicalVisitHistory, type Patient, type PatientStatus } from "./types/patient";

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

export function PatientForm({ patient, onClose, onSaved }: {
  patient?: Patient;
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
    const chart = patient ? chartFromPatient(patient) : {};
    chart.medical_history = {
      ...((chart.medical_history as Record<string, unknown> | undefined) ?? {}),
      allergies: parseList(form, "allergies"),
      medications: parseList(form, "medications"),
      conditions: parseList(form, "conditions"),
      surgeries: parseList(form, "surgeries"),
    };
    const vitals = {
      height: value("vit_height"), weight: value("vit_weight"),
      blood_pressure: value("vit_blood_pressure"), heart_rate: value("vit_heart_rate"),
      temperature: value("vit_temperature"),
      last_updated: patient?.vitals?.lastUpdated
        || (value("vit_height") || value("vit_weight") || value("vit_blood_pressure")
          || value("vit_heart_rate") || value("vit_temperature")
          ? new Date().toISOString().slice(0, 10) : ""),
    };
    chart.vitals = vitals;
    chart.medical_visit_history = visits.map(visit => ({
      id: visit.id, date: visit.date, doctor: visit.doctor, diagnosis: visit.diagnosis,
      clinical_notes: visit.clinicalNotes, next_appointment: visit.nextAppointment,
      appointment_id: visit.appointmentId ?? null,
    }));
    setSaving(true);
    setError("");
    try {
      const registration = {
        name: value("name"),
        email: optional("email"),
        phone: optional("phone"),
        age: derivedAge ?? (value("age") ? Number(value("age")) : null),
        date_of_birth: optional("date_of_birth"),
        gender: (value("gender") || null) as "male" | "female" | "other" | null,
        status: (value("status") || null) as PatientStatus | null,
        external_id: optional("external_id"),
        address: optional("address"),
        emergency_contact_name: optional("emergency_contact_name"),
        emergency_contact_phone: optional("emergency_contact_phone"),
        emergency_contact_relationship: optional("emergency_contact_relationship"),
        insurance_provider: optional("insurance_provider"),
        insurance_policy_number: optional("insurance_policy_number"),
        chart,
      };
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

  return (
    <dialog ref={dialog} onClose={onClose} onCancel={event => { if (saving) event.preventDefault(); }}
      aria-labelledby="registration-title">
      <h2 id="registration-title">{editing ? "Edit patient" : "Add patient"}</h2>
      <form className="registration" onSubmit={submit} autoComplete="off">
        <fieldset>
          <legend>Personal information</legend>
          <label>Full name<input name="name" required maxLength={160} autoFocus defaultValue={info?.name ?? ""} /></label>
          <label>Date of birth (optional)<input type="date" name="date_of_birth" value={dateOfBirth}
            onChange={event => setDateOfBirth(event.target.value)} /></label>
          {derivedAge !== null
            ? <label>Age<input name="age" value={derivedAge} readOnly /></label>
            : <label>Age (optional)<input type="number" name="age" min="0" max="130" step="1" defaultValue={info?.age ?? ""} /></label>}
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
          <label>External ID (optional)<input name="external_id" maxLength={64} placeholder="e.g. EXT-12345"
            defaultValue={patient && patient.externalId !== patient.id ? patient.externalId : ""} /></label>
        </fieldset>
        <fieldset>
          <legend>Contact details</legend>
          <label>Email (optional)<input type="email" name="email" maxLength={254} defaultValue={contact?.email ?? ""} /></label>
          <label>Phone (optional)<input type="tel" name="phone" maxLength={48} defaultValue={contact?.phone ?? ""} /></label>
          <label>Address (optional)<textarea name="address" maxLength={500} rows={2} defaultValue={contact?.address ?? ""} /></label>
        </fieldset>
        <fieldset>
          <legend>Emergency contact (optional)</legend>
          <label>Name<input name="emergency_contact_name" maxLength={160} defaultValue={emergency?.name ?? ""} /></label>
          <label>Phone<input name="emergency_contact_phone" maxLength={48} defaultValue={emergency?.phone ?? ""} /></label>
          <label>Relationship<input name="emergency_contact_relationship" maxLength={80} placeholder="e.g. Spouse, Parent" defaultValue={emergency?.relationship ?? ""} /></label>
        </fieldset>
        <fieldset>
          <legend>Insurance (optional)</legend>
          <label>Provider<input name="insurance_provider" maxLength={160} defaultValue={insurance?.provider ?? ""} /></label>
          <label>Policy number<input name="insurance_policy_number" maxLength={80} defaultValue={insurance?.policyNumber ?? ""} /></label>
        </fieldset>
        <fieldset>
          <legend>Medical history (optional)</legend>
          <label>Allergies<textarea name="allergies" rows={2} placeholder="One per line" defaultValue={(history?.allergies ?? []).join("\n")} /></label>
          <label>Medications<textarea name="medications" rows={2} placeholder="One per line" defaultValue={(history?.medications ?? []).join("\n")} /></label>
          <label>Conditions<textarea name="conditions" rows={2} placeholder="One per line" defaultValue={(history?.conditions ?? []).join("\n")} /></label>
          <label>Surgeries<textarea name="surgeries" rows={2} placeholder="One per line" defaultValue={(history?.surgeries ?? []).join("\n")} /></label>
        </fieldset>
        <fieldset>
          <legend>Vitals (optional)</legend>
          <label>Height<input name="vit_height" maxLength={40} defaultValue={vitals?.height ?? ""} /></label>
          <label>Weight<input name="vit_weight" maxLength={40} defaultValue={vitals?.weight ?? ""} /></label>
          <label>Blood pressure<input name="vit_blood_pressure" maxLength={40} defaultValue={vitals?.bloodPressure ?? ""} /></label>
          <label>Heart rate<input name="vit_heart_rate" maxLength={40} defaultValue={vitals?.heartRate ?? ""} /></label>
          <label>Temperature<input name="vit_temperature" maxLength={40} defaultValue={vitals?.temperature ?? ""} /></label>
        </fieldset>
        <fieldset>
          <legend>Visit history</legend>
          {visits.map((visit, index) => (
            <div className="visit-entry" key={visit.id}>
              <label>Visit date<input type="date" value={visit.date} onChange={e => setVisit(index, "date", e.target.value)} /></label>
              <label>Doctor<input value={visit.doctor} maxLength={160} onChange={e => setVisit(index, "doctor", e.target.value)} /></label>
              <label>Diagnosis<input value={visit.diagnosis} maxLength={1000} onChange={e => setVisit(index, "diagnosis", e.target.value)} /></label>
              <label>Clinical notes<textarea rows={2} value={visit.clinicalNotes} maxLength={5000} onChange={e => setVisit(index, "clinicalNotes", e.target.value)} /></label>
              <label>Next appointment<input type="date" value={visit.nextAppointment} onChange={e => setVisit(index, "nextAppointment", e.target.value)} /></label>
              <button type="button" className="plain-button" onClick={() => setVisits(current => current.filter((_, i) => i !== index))}>
                Remove visit
              </button>
            </div>
          ))}
          <button type="button" className="plain-button" onClick={() => setVisits(current => [...current, emptyVisit()])}>
            Add visit
          </button>
        </fieldset>
        {error && <p role="alert">{error}</p>}
        <div className="form-actions">
          <button type="button" className="plain-button" disabled={saving} onClick={() => dialog.current?.close()}>Cancel</button>
          <button className="primary-button" disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Save patient"}</button>
        </div>
      </form>
    </dialog>
  );
}
