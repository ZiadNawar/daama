import { useEffect, useRef, useState, type FormEvent } from "react";
import { createAppointment, deleteAppointment, updateAppointment } from "@/calendar-api";
import { TREATMENT_TYPES } from "@/components/calendar/types";
import { Button } from "@/components/ui/primitives/button";
import { Input } from "@/components/ui/inputs/input";
import { Textarea } from "@/components/ui/inputs/textarea";
import { formatLocalDate } from "@/utils/date-format";
import type { Appointment } from "@/types/appointment";
import type { Patient } from "@/types/patient";

/**
 * Appointment form with the patient management system's field set
 * (billing items are cloud-only and omitted).
 */
export function AppointmentForm({ patients, appointment, preset, onClose, onSaved, onDeleted }: {
  patients: Patient[];
  appointment?: Appointment;
  preset?: Date;
  onClose: () => void;
  onSaved: (appointment: Appointment) => void;
  onDeleted: (id: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [id] = useState(() => appointment?.id ?? crypto.randomUUID());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const editing = Boolean(appointment);

  useEffect(() => { dialog.current?.showModal(); }, []);

  const initialDate = appointment?.date ?? (preset ? formatLocalDate(preset) : formatLocalDate());
  const initialTime = appointment?.time ?? (preset
    ? `${String(preset.getHours()).padStart(2, "0")}:${String(preset.getMinutes()).padStart(2, "0")}`
    : "09:00");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? "").trim();
    setSaving(true);
    setError("");
    try {
      const input = {
        patientId: value("patient_id"),
        date: value("date"),
        time: value("time"),
        duration: Number(value("duration")) || 30,
        status: value("status") as Appointment["status"],
        doctorName: value("doctor_name"),
        chairNumber: value("chair_number") ? Number(value("chair_number")) : undefined,
        type: value("type") || "Other",
        notes: value("notes") || undefined,
      };
      const saved = editing ? await updateAppointment(id, input) : await createAppointment(id, input);
      onSaved(saved);
    } catch (reason) {
      setError(reason instanceof TypeError ? "Connection interrupted. Retry to confirm this appointment."
        : reason instanceof Error ? reason.message : "Could not save the appointment.");
      setSaving(false);
    }
  }

  async function remove() {
    if (!confirmingDelete) {
      setConfirmingDelete(true);
      return;
    }
    setSaving(true);
    setError("");
    try {
      await deleteAppointment(id);
      onDeleted(id);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not delete the appointment.");
      setSaving(false);
      setConfirmingDelete(false);
    }
  }

  return (
    <dialog ref={dialog} onClose={onClose} onCancel={event => { if (saving) event.preventDefault(); }}
      onClick={event => { if (event.target === dialog.current && !saving) dialog.current?.close(); }}
      aria-labelledby="appointment-title">
      <h2 id="appointment-title" className="text-lg font-semibold">{editing ? "Edit appointment" : "New appointment"}</h2>
      <form className="registration" onSubmit={submit} autoComplete="off">
        <label>Patient *
          <select name="patient_id" required defaultValue={appointment?.patientId ?? ""}>
            <option value="" disabled>Select a patient</option>
            {patients.map(patient => (
              <option key={patient.id} value={patient.id}>{patient.info.name}</option>
            ))}
          </select>
        </label>
        <label>Status
          <select name="status" defaultValue={appointment?.status ?? "scheduled"}>
            <option value="scheduled">Scheduled</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="no-show">No Show</option>
          </select>
        </label>
        <label>Date *
          <Input type="date" name="date" required defaultValue={initialDate} />
        </label>
        <label>Time *
          <Input type="time" name="time" required defaultValue={initialTime} />
        </label>
        <label>Duration (minutes) *
          <Input type="number" name="duration" required min={5} max={480} step={5} defaultValue={appointment?.duration ?? 30} />
        </label>
        <label>Doctor / Provider
          <Input name="doctor_name" maxLength={160} placeholder="Dr. Smith" defaultValue={appointment?.doctorName ?? ""} />
        </label>
        <label>Chair Number
          <Input type="number" name="chair_number" min={1} max={50} defaultValue={appointment?.chairNumber ?? ""} />
        </label>
        <label>Appointment Type *
          <select name="type" defaultValue={appointment?.type ?? "Other"}>
            {TREATMENT_TYPES.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </label>
        <label>Notes
          <Textarea name="notes" placeholder="Additional notes about the appointment..." defaultValue={appointment?.notes ?? ""} />
        </label>
        {error && <p role="alert">{error}</p>}
        <div className="form-actions">
          {editing && (
            <Button type="button" variant="destructive" size="sm" disabled={saving} onClick={remove}>
              {confirmingDelete ? "Confirm delete" : "Delete appointment"}
            </Button>
          )}
          <span className="flex gap-2 ml-auto">
            <Button type="button" variant="outline" size="sm" disabled={saving} onClick={() => dialog.current?.close()}>Cancel</Button>
            <Button type="submit" size="sm" disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Save appointment"}</Button>
          </span>
        </div>
      </form>
    </dialog>
  );
}
