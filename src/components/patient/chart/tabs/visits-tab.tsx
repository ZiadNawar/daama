import { useEffect, useState, type FormEvent } from "react";
import { Patient, type MedicalVisitHistory } from "@/types/patient";
import type { Appointment } from "@/types/appointment";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/layout/card";
import { Button } from "@/components/ui/primitives/button";
import { Calendar, Clock, Pencil, Plus } from "lucide-react";
import { updatePatient } from "@/directory-api";
import { VisitFields, applyPatientSection, registrationFromPatient } from "@/new-patient";
import { formatLocalDate } from "@/utils/date-format";
import type { EditSignal } from "./profile-tab";

const emptyVisit = (): MedicalVisitHistory => ({
    id: crypto.randomUUID(), date: formatLocalDate(), doctor: "", diagnosis: "", clinicalNotes: "", nextAppointment: "",
});

/**
 * Visits with in-place editing: "Add visit" and each visit's pencil
 * turn the form into a card right here in the list — no modal.
 */
export function PatientVisits({ patient, appointments = [], editSignal, onPatientUpdated }: {
    patient: Patient;
    appointments?: Appointment[];
    editSignal: EditSignal | null;
    onPatientUpdated: (patient: Patient) => void;
}) {
    const visits = [...(patient.medicalVisitHistory ?? [])].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    const upcoming = [...appointments].sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));

    const [draft, setDraft] = useState<MedicalVisitHistory | null>(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (editSignal?.section === "visits") {
            setDraft(emptyVisit());
            setError("");
        }
        // editSignal.nonce is the trigger.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [editSignal?.nonce]);

    function setDraftField(field: keyof MedicalVisitHistory, value: string) {
        setDraft(current => current ? { ...current, [field]: value } : current);
    }

    async function saveVisits(nextVisits: MedicalVisitHistory[]) {
        const registration = registrationFromPatient(patient);
        applyPatientSection(registration, patient, "visits", new FormData(), nextVisits);
        setSaving(true);
        setError("");
        try {
            onPatientUpdated(await updatePatient(patient.id, registration));
            setDraft(null);
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not save the visit.");
        } finally {
            setSaving(false);
        }
    }

    function saveDraft(event: FormEvent) {
        event.preventDefault();
        if (!draft || saving) return;
        const existing = patient.medicalVisitHistory ?? [];
        const next = existing.some(visit => visit.id === draft.id)
            ? existing.map(visit => visit.id === draft.id ? draft : visit)
            : [...existing, draft];
        void saveVisits(next);
    }

    function removeDraft() {
        if (!draft || saving) return;
        void saveVisits((patient.medicalVisitHistory ?? []).filter(visit => visit.id !== draft.id));
    }

    const isNewDraft = draft !== null && !(patient.medicalVisitHistory ?? []).some(visit => visit.id === draft.id);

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
                        <CardTitle>{isNewDraft ? "New visit" : "Edit visit"}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form className="registration" onSubmit={saveDraft} autoComplete="off">
                            <VisitFields visit={draft} onChange={setDraftField} />
                            {error && <p role="alert">{error}</p>}
                            <div className="form-actions">
                                {!isNewDraft && (
                                    <Button type="button" variant="destructive" size="sm" disabled={saving} onClick={removeDraft} className="mr-auto">
                                        Remove visit
                                    </Button>
                                )}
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
                                {visit.date || "—"}{visit.doctor ? ` · Dr. ${visit.doctor}` : ""}
                            </span>
                            <Button
                                variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-foreground"
                                onClick={() => { setDraft({ ...visit }); setError(""); }}
                                aria-label="Edit visit" title="Edit visit"
                            >
                                <Pencil className="h-4 w-4" />
                            </Button>
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        {visit.diagnosis && <p className="text-sm"><strong>Diagnosis:</strong> {visit.diagnosis}</p>}
                        {visit.clinicalNotes && (
                            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{visit.clinicalNotes}</p>
                        )}
                        {visit.nextAppointment && (
                            <p className="text-sm text-muted-foreground">Next appointment: {visit.nextAppointment}</p>
                        )}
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
        </div>
    );
}
