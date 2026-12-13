import { useState, type FormEvent } from "react";
import { createAppointment, deleteAppointment, updateAppointment } from "@/calendar-api";
import { TREATMENT_TYPES } from "@/components/calendar/types";
import { Button } from "@/components/ui/primitives/button";
import { Input } from "@/components/ui/inputs/input";
import { Textarea } from "@/components/ui/inputs/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/overlay/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/inputs/select";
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
  const [id] = useState(() => appointment?.id ?? crypto.randomUUID());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const editing = Boolean(appointment);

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
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent
        className="sm:max-w-2xl md:max-w-2xl lg:max-w-2xl max-h-[90vh] overflow-y-auto"
        onPointerDownOutside={event => { if (saving) event.preventDefault(); }}
        onInteractOutside={event => { if (saving) event.preventDefault(); }}
      >
      <form className="registration" onSubmit={submit} autoComplete="off">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit appointment" : "New appointment"}</DialogTitle>
        </DialogHeader>
        <label>Patient *
          <Select name="patient_id" required defaultValue={appointment?.patientId}>
            <SelectTrigger><SelectValue placeholder="Select a patient" /></SelectTrigger>
            <SelectContent>
              {patients.map(patient => (
                <SelectItem key={patient.id} value={patient.id}>{patient.info.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        <label>Status
          <Select name="status" defaultValue={appointment?.status ?? "scheduled"}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="scheduled">Scheduled</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
              <SelectItem value="no-show">No Show</SelectItem>
            </SelectContent>
          </Select>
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
          <Select name="type" defaultValue={appointment?.type ?? "Other"}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {TREATMENT_TYPES.map(type => (
                <SelectItem key={type} value={type}>{type}</SelectItem>
              ))}
            </SelectContent>
          </Select>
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
            <Button type="button" variant="outline" size="sm" disabled={saving} onClick={onClose}>Cancel</Button>
            <Button type="submit" size="sm" disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Save appointment"}</Button>
          </span>
        </div>
      </form>
      </DialogContent>
    </Dialog>
  );
}
