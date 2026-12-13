import { useState, type FormEvent } from "react";
import { registerPatient, type PatientRegistration } from "./directory-api";
import { Button } from "@/components/ui/primitives/button";
import { Input } from "@/components/ui/inputs/input";
import { Textarea } from "@/components/ui/inputs/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/overlay/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/inputs/select";
import { PATIENT_STATUS_CONFIG, type MedicalVisitHistory, type Patient, type PatientStatus } from "./types/patient";
import { formatLocalDate } from "@/utils/date-format";

export type PatientEditSection =
  | "personal" | "contact" | "insurance" | "medical" | "vitals" | "visits";

export function ageFromDateOfBirth(dateOfBirth: string): number | null {
  const born = new Date(`${dateOfBirth}T00:00:00`);
  if (Number.isNaN(born.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - born.getFullYear();
  if (today < new Date(today.getFullYear(), born.getMonth(), born.getDate())) age -= 1;
  return age >= 0 && age <= 130 ? age : null;
}

export function parseList(form: FormData, key: string): string[] {
  return String(form.get(key) ?? "").split(/[\n,]+/).map(item => item.trim()).filter(Boolean);
}

export function parseLines(value: string): string[] {
  return value.split(/[\n,]+/).map(item => item.trim()).filter(Boolean);
}

const emptyVisit = (): MedicalVisitHistory => ({
  id: crypto.randomUUID(), date: "", doctor: "", diagnosis: "", clinicalNotes: "", nextAppointment: "",
});

/** Blank registration for a new patient. */
export function blankRegistration(): PatientRegistration {
  return {
    name: "", email: null, phone: null, age: null, date_of_birth: null, gender: null,
    status: null, external_id: null, address: null, emergency_contact_name: null,
    emergency_contact_phone: null, emergency_contact_relationship: null,
    insurance_provider: null, insurance_policy_number: null, chart: {},
  };
}

/** Current values of an existing patient, used for sections an edit does not show. */
export function registrationFromPatient(patient: Patient): PatientRegistration {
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
    chart: chartOf(patient),
  };
}

function chartOf(patient: Patient): Record<string, unknown> {
  const sections = {
    medicalHistory: patient.medicalHistory,
    medicalVisitHistory: patient.medicalVisitHistory,
    vitals: patient.vitals,
    callHistory: patient.callHistory,
    documents: patient.documents,
    media: patient.media,
  };
  const snakify = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(snakify);
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.entries(value).map(([key, entry]) => [
        key.replace(/([A-Z])/g, "_$1").toLowerCase(), snakify(entry)]));
    }
    return value;
  };
  return snakify(sections) as Record<string, unknown>;
}

/**
 * Overlay one section's form fields onto a registration. Sections not
 * applied keep their existing values, so a section edit never wipes
 * the rest of the record.
 */
export function applyPatientSection(
  registration: PatientRegistration,
  patient: Patient | undefined,
  section: PatientEditSection | "full",
  form: FormData,
  visits?: MedicalVisitHistory[],
) {
  const value = (key: string) => String(form.get(key) ?? "").trim();
  const optional = (key: string) => value(key) || null;
  const show = (name: PatientEditSection) => section === "full" || section === name;
  const chart = registration.chart;

  if (show("personal")) {
    registration.name = value("name");
    registration.date_of_birth = optional("date_of_birth");
    registration.age = ageFromDateOfBirth(value("date_of_birth"))
      ?? (value("age") ? Number(value("age")) : null);
    const gender = value("gender");
    registration.gender = gender && gender !== "__none" ? gender as PatientRegistration["gender"] : null;
    const status = value("status");
    registration.status = status && status !== "__none" ? status as PatientStatus : null;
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
    chart.medical_visit_history = (visits ?? []).map(visit => ({
      id: visit.id, date: visit.date, doctor: visit.doctor, diagnosis: visit.diagnosis,
      clinical_notes: visit.clinicalNotes, next_appointment: visit.nextAppointment,
      appointment_id: visit.appointmentId ?? null,
    }));
  }
}

export function PersonalFields({ patient, dateOfBirth, onDateOfBirthChange }: {
  patient?: Patient;
  dateOfBirth: string;
  onDateOfBirthChange: (value: string) => void;
}) {
  const derivedAge = dateOfBirth ? ageFromDateOfBirth(dateOfBirth) : null;
  return (
    <>
      <label>Full name<Input name="name" required maxLength={160} autoFocus defaultValue={patient?.info.name ?? ""} /></label>
      <label>Date of birth (optional)<Input type="date" name="date_of_birth" max={formatLocalDate()} value={dateOfBirth}
        onChange={event => onDateOfBirthChange(event.target.value)} /></label>
      {derivedAge !== null
        ? <label>Age<Input name="age" value={derivedAge} readOnly /></label>
        : <label>Age (optional)<Input type="number" name="age" min="0" max="130" step="1" defaultValue={patient?.info.age ?? ""} /></label>}
      <label>Gender (optional)
        <Select name="gender" defaultValue={patient?.info.gender ?? "__none"}>
          <SelectTrigger><SelectValue placeholder="Not recorded" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__none">Not recorded</SelectItem>
            <SelectItem value="male">Male</SelectItem>
            <SelectItem value="female">Female</SelectItem>
          </SelectContent>
        </Select>
      </label>
      <label>Status (optional)
        <Select name="status" defaultValue={patient?.status ?? "__none"}>
          <SelectTrigger><SelectValue placeholder="Not recorded" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__none">Not recorded</SelectItem>
            {Object.entries(PATIENT_STATUS_CONFIG).map(([value, { label }]) =>
              <SelectItem key={value} value={value}>{label}</SelectItem>)}
          </SelectContent>
        </Select>
      </label>
      <label>External ID (optional)<Input name="external_id" maxLength={64} placeholder="e.g. EXT-12345"
        defaultValue={patient && patient.externalId !== patient.id ? patient.externalId : ""} /></label>
    </>
  );
}

export function ContactFields({ patient }: { patient?: Patient }) {
  const contact = patient?.contactDetails;
  const emergency = patient?.emergencyContact;
  return (
    <>
      <label>Email (optional)<Input type="email" name="email" maxLength={254} defaultValue={contact?.email ?? ""} /></label>
      <label>Phone (optional)<Input type="tel" name="phone" maxLength={48} defaultValue={contact?.phone ?? ""} /></label>
      <label>Address (optional)<Textarea name="address" maxLength={500} rows={2} defaultValue={contact?.address ?? ""} /></label>
      <label>Emergency contact name (optional)<Input name="emergency_contact_name" maxLength={160} defaultValue={emergency?.name ?? ""} /></label>
      <label>Emergency contact phone (optional)<Input name="emergency_contact_phone" maxLength={48} defaultValue={emergency?.phone ?? ""} /></label>
      <label>Emergency relationship (optional)<Input name="emergency_contact_relationship" maxLength={80} placeholder="e.g. Spouse, Parent" defaultValue={emergency?.relationship ?? ""} /></label>
    </>
  );
}

export function InsuranceFields({ patient }: { patient?: Patient }) {
  const insurance = patient?.insurance;
  return (
    <>
      <label>Provider<Input name="insurance_provider" maxLength={160} defaultValue={insurance?.provider ?? ""} /></label>
      <label>Policy number<Input name="insurance_policy_number" maxLength={80} defaultValue={insurance?.policyNumber ?? ""} /></label>
    </>
  );
}

export function MedicalFields({ patient }: { patient?: Patient }) {
  const history = patient?.medicalHistory;
  return (
    <>
      <label>Allergies<Textarea name="allergies" rows={2} placeholder="One per line" defaultValue={(history?.allergies ?? []).join("\n")} /></label>
      <label>Medications<Textarea name="medications" rows={2} placeholder="One per line" defaultValue={(history?.medications ?? []).join("\n")} /></label>
      <label>Conditions<Textarea name="conditions" rows={2} placeholder="One per line" defaultValue={(history?.conditions ?? []).join("\n")} /></label>
      <label>Surgeries<Textarea name="surgeries" rows={2} placeholder="One per line" defaultValue={(history?.surgeries ?? []).join("\n")} /></label>
    </>
  );
}

export function VitalsFields({ patient }: { patient?: Patient }) {
  const vitals = patient?.vitals;
  return (
    <>
      <label>Height<Input name="vit_height" maxLength={40} defaultValue={vitals?.height ?? ""} /></label>
      <label>Weight<Input name="vit_weight" maxLength={40} defaultValue={vitals?.weight ?? ""} /></label>
      <label>Blood pressure<Input name="vit_blood_pressure" maxLength={40} defaultValue={vitals?.bloodPressure ?? ""} /></label>
      <label>Heart rate<Input name="vit_heart_rate" maxLength={40} defaultValue={vitals?.heartRate ?? ""} /></label>
      <label>Temperature<Input name="vit_temperature" maxLength={40} defaultValue={vitals?.temperature ?? ""} /></label>
    </>
  );
}

export function VisitFields({ visit, onChange }: {
  visit: MedicalVisitHistory;
  onChange: (field: keyof MedicalVisitHistory, value: string) => void;
}) {
  return (
    <>
      <label>Visit date<Input type="date" value={visit.date} onChange={e => onChange("date", e.target.value)} /></label>
      <label>Doctor<Input value={visit.doctor} maxLength={160} onChange={e => onChange("doctor", e.target.value)} /></label>
      <label>Diagnosis<Input value={visit.diagnosis} maxLength={1000} onChange={e => onChange("diagnosis", e.target.value)} /></label>
      <label>Clinical notes<Textarea rows={2} value={visit.clinicalNotes} maxLength={5000} onChange={e => onChange("clinicalNotes", e.target.value)} /></label>
      <label>Next appointment<Input type="date" value={visit.nextAppointment} onChange={e => onChange("nextAppointment", e.target.value)} /></label>
    </>
  );
}

/**
 * Create-patient dialog (all sections). Editing an existing patient
 * happens inline on the chart cards, not here.
 */
export function PatientForm({ onClose, onSaved }: {
  onClose: () => void;
  onSaved: (patient: Patient) => void;
}) {
  const [id] = useState(() => crypto.randomUUID());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [visits, setVisits] = useState<MedicalVisitHistory[]>([]);

  function setVisit(index: number, field: keyof MedicalVisitHistory, value: string) {
    setVisits(current => current.map((visit, i) => i === index ? { ...visit, [field]: value } : visit));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const registration = blankRegistration();
    applyPatientSection(registration, undefined, "full", new FormData(event.currentTarget), visits);
    setSaving(true);
    setError("");
    try {
      onSaved(await registerPatient(id, registration));
    } catch (reason) {
      setError(reason instanceof TypeError ? "Connection interrupted. Retry to confirm this registration."
        : reason instanceof Error ? reason.message : "Could not save the patient.");
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent
        className="sm:max-w-2xl md:max-w-2xl lg:max-w-2xl max-h-[90vh] overflow-y-auto"
        onPointerDownOutside={event => { if (saving) event.preventDefault(); }}
        onInteractOutside={event => { if (saving) event.preventDefault(); }}
      >
      <form className="registration" onSubmit={submit} autoComplete="off">
        <DialogHeader>
          <DialogTitle>Add patient</DialogTitle>
        </DialogHeader>
        <fieldset>
          <legend>Personal information</legend>
          <PersonalFields dateOfBirth={dateOfBirth} onDateOfBirthChange={setDateOfBirth} />
        </fieldset>
        <fieldset>
          <legend>Contact details</legend>
          <ContactFields />
        </fieldset>
        <fieldset>
          <legend>Insurance (optional)</legend>
          <InsuranceFields />
        </fieldset>
        <fieldset>
          <legend>Medical history (optional)</legend>
          <MedicalFields />
        </fieldset>
        <fieldset>
          <legend>Vitals (optional)</legend>
          <VitalsFields />
        </fieldset>
        <fieldset>
          <legend>Visit history</legend>
          {visits.map((visit, index) => (
            <div className="visit-entry" key={visit.id}>
              <VisitFields visit={visit} onChange={(field, value) => setVisit(index, field, value)} />
              <Button type="button" variant="outline" size="sm" onClick={() => setVisits(current => current.filter((_, i) => i !== index))}>
                Remove visit
              </Button>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={() => setVisits(current => [...current, emptyVisit()])}>
            Add visit
          </Button>
        </fieldset>
        {error && <p role="alert">{error}</p>}
        <div className="form-actions">
          <Button type="button" variant="outline" size="sm" disabled={saving} onClick={onClose}>Cancel</Button>
          <Button type="submit" size="sm" disabled={saving}>{saving ? "Saving…" : "Save patient"}</Button>
        </div>
      </form>
      </DialogContent>
    </Dialog>
  );
}
