import { useEffect, useState, type FormEvent } from "react";
import { Patient, type MedicalVisitHistory } from "@/types/patient";
import type { Appointment } from "@/types/appointment";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/layout/card";
import { Button } from "@/components/ui/primitives/button";
import { DeleteConfirmationDialog } from "@/components/ui/overlay/delete-confirmation-dialog";
import { Calendar, Clock, Plus, Trash2 } from "lucide-react";
import { updatePatient, type PatientRegistration } from "@/directory-api";
import { VisitFields, registrationFromPatient } from "@/new-patient";
import { InlineField } from "@/components/patient/chart/inline-field";
import { formatLocalDate } from "@/utils/date-format";

const emptyVisit = (): MedicalVisitHistory => ({
    id: crypto.randomUUID(), date: formatLocalDate(), doctor: "", diagnosis: "", clinicalNotes: "", nextAppointment: "",
});

function toStoredVisit(visit: MedicalVisitHistory) {
    return {
        id: visit.id, date: visit.date, doctor: visit.doctor, diagnosis: visit.diagnosis,
        clinical_notes: visit.clinicalNotes, next_appointment: visit.nextAppointment,
        appointment_id: visit.appointmentId ?? null,
    };
}

/**
 * Visits with per-field in-place editing: each value on a visit card
 * has its own pencil; "Add visit" opens an inline form card here.
 */
export function PatientVisits({ patient, appointments = [], editRequest, onPatientUpdated }: {
    patient: Patient;
    appointments?: Appointment[];
    editRequest: { field: string; nonce: number } | null;
    onPatientUpdated: (patient: Patient) => void;
}) {
    const visits = [...(patient.medicalVisitHistory ?? [])].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    const upcoming = [...appointments].sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));

    const [draft, setDraft] = useState<MedicalVisitHistory | null>(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [deleteVisit, setDeleteVisit] = useState<MedicalVisitHistory | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        if (editRequest?.field === "visits") {
            setDraft(emptyVisit());
            setError("");
        }
        // editRequest.nonce is the trigger.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [editRequest?.nonce]);

    function setDraftField(field: keyof MedicalVisitHistory, value: string) {
        setDraft(current => current ? { ...current, [field]: value } : current);
    }

    async function saveVisits(nextVisits: MedicalVisitHistory[]) {
        const registration: PatientRegistration = registrationFromPatient(patient);
        registration.chart.medical_visit_history = nextVisits.map(toStoredVisit);
        onPatientUpdated(await updatePatient(patient.id, registration));
    }

    async function saveVisitField(visit: MedicalVisitHistory, field: keyof MedicalVisitHistory, value: string) {
        const next = (patient.medicalVisitHistory ?? []).map(item =>
            item.id === visit.id ? { ...item, [field]: value } : item);
        await saveVisits(next);
    }

    async function saveDraft(event: FormEvent) {
        event.preventDefault();
        if (!draft || saving) return;
        setSaving(true);
        setError("");
        try {
            await saveVisits([...(patient.medicalVisitHistory ?? []), draft]);
            setDraft(null);
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not save the visit.");
        } finally {
            setSaving(false);
        }
    }

    async function removeVisit() {
        if (!deleteVisit || isDeleting) return;
        setIsDeleting(true);
        try {
            await saveVisits((patient.medicalVisitHistory ?? []).filter(visit => visit.id !== deleteVisit.id));
            setDeleteVisit(null);
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not delete the visit.");
            setDeleteVisit(null);
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <div className="space-y-4 md:space-y-6">
            <div className="flex justify-end">
                <Button size="sm" onClick={() => { setDraft(emptyVisit()); setError(""); }}>
                    <Plus className="h-4 w-4 mr-1.5" />
                    Add visit
                </Button>
            </div>

            {draft && (
                <Card className="transition-all duration-300 border-muted/50 shadow-sm">
                    <CardHeader>
                        <CardTitle>New visit</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form className="registration" onSubmit={saveDraft} autoComplete="off">
                            <VisitFields visit={draft} onChange={setDraftField} />
                            {error && <p role="alert">{error}</p>}
                            <div className="form-actions">
                                <Button type="button" variant="outline" size="sm" disabled={saving} onClick={() => setDraft(null)}>Cancel</Button>
                                <Button type="submit" size="sm" disabled={saving}>{saving ? "Saving…" : "Save visit"}</Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            )}

            {!visits.length && !upcoming.length && !draft && (
                <p className="text-muted-foreground italic">No visits recorded yet.</p>
            )}
            {visits.map(visit => (
                <Card key={visit.id || `${visit.date}-${visit.doctor}`} className="transition-all duration-300 border-muted/50 shadow-sm">
                    <CardHeader>
                        <CardTitle className="flex items-center justify-between text-base">
                            <span className="flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-primary" />
                                Visit
                            </span>
                            <Button
                                variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                onClick={() => setDeleteVisit(visit)}
                                aria-label="Delete visit" title="Delete visit"
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <InlineField
                            label="Visit date" type="date" value={visit.date}
                            onSave={async value => saveVisitField(visit, "date", value)}
                        />
                        <InlineField
                            label="Doctor" value={visit.doctor}
                            displayValue={visit.doctor ? `Dr. ${visit.doctor}` : undefined}
                            onSave={async value => saveVisitField(visit, "doctor", value)}
                        />
                        <InlineField
                            label="Diagnosis" value={visit.diagnosis}
                            onSave={async value => saveVisitField(visit, "diagnosis", value)}
                        />
                        <InlineField
                            label="Next appointment" type="date" value={visit.nextAppointment}
                            onSave={async value => saveVisitField(visit, "nextAppointment", value)}
                        />
                        <div className="md:col-span-2">
                            <InlineField
                                label="Clinical notes" type="textarea" value={visit.clinicalNotes}
                                onSave={async value => saveVisitField(visit, "clinicalNotes", value)}
                            />
                        </div>
                    </CardContent>
                </Card>
            ))}
            {!!upcoming.length && (
                <Card className="transition-all duration-300 border-muted/50 shadow-sm">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Clock className="h-4 w-4 text-primary" />
                            Appointments
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        {upcoming.map(appointment => (
                            <p className="text-sm" key={appointment.id}>
                                <strong>{appointment.date} · {appointment.time}</strong>
                                {" · "}{appointment.type} · {appointment.status}
                                {appointment.doctorName ? ` · ${appointment.doctorName}` : ""}
                                {appointment.chairNumber ? ` · Chair ${appointment.chairNumber}` : ""}
                                {appointment.notes ? ` — ${appointment.notes}` : ""}
                            </p>
                        ))}
                    </CardContent>
                </Card>
            )}

            <DeleteConfirmationDialog
                open={!!deleteVisit}
                onOpenChange={(open) => !open && setDeleteVisit(null)}
                onConfirm={removeVisit}
                title="Delete visit"
                description={deleteVisit ? `Are you sure you want to delete the visit on ${deleteVisit.date || "—"}? this action cannot be undone.` : ""}
                isDeleting={isDeleting}
            />
        </div>
    );
}
