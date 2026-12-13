import { Patient } from "@/types/patient";
import type { Appointment } from "@/types/appointment";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/layout/card";
import { Button } from "@/components/ui/primitives/button";
import { Calendar, Clock, Pencil, Plus } from "lucide-react";
import type { PatientEditSection } from "@/new-patient";

/** Visit history (medical visit history), most recent first, plus appointments. */
export function PatientVisits({ patient, appointments = [], onEditSection }: {
    patient: Patient;
    appointments?: Appointment[];
    onEditSection: (section: PatientEditSection) => void;
}) {
    const visits = [...(patient.medicalVisitHistory ?? [])].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    const upcoming = [...appointments].sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));

    return (
        <div className="space-y-4 md:space-y-6">
            <div className="flex justify-end">
                <Button size="sm" onClick={() => onEditSection("visits")}>
                    <Plus className="h-4 w-4 mr-1.5" />
                    Add visit
                </Button>
            </div>
            {!visits.length && !upcoming.length && (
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
                                onClick={() => onEditSection("visits")} aria-label="Edit visit" title="Edit visit"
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
