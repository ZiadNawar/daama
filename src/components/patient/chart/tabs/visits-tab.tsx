import { Patient } from "@/types/patient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/layout/card";
import { Calendar } from "lucide-react";

/** Visit history (medical visit history), most recent first. */
export function PatientVisits({ patient }: { patient: Patient }) {
    const visits = [...(patient.medicalVisitHistory ?? [])].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    if (!visits.length) {
        return <p className="text-muted-foreground italic">No visits recorded yet.</p>;
    }

    return (
        <div className="space-y-4 md:space-y-6">
            {visits.map(visit => (
                <Card key={visit.id || `${visit.date}-${visit.doctor}`} className="transition-all duration-300 border-muted/50 shadow-sm">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Calendar className="h-4 w-4 text-primary" />
                            {visit.date || "—"}{visit.doctor ? ` · Dr. ${visit.doctor}` : ""}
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
        </div>
    );
}
