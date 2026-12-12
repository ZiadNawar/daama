import { Patient } from "@/types/patient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/layout/card";
import { Phone } from "lucide-react";

/** Call history stored as data only; Daama places no calls. */
export function PatientCalls({ patient }: { patient: Patient }) {
    const calls = patient.callHistory ?? [];

    if (!calls.length) {
        return <p className="text-muted-foreground italic">No calls recorded yet.</p>;
    }

    return (
        <div className="space-y-4 md:space-y-6">
            {calls.map(call => (
                <Card key={call.id || `${call.date}-${call.type}`} className="transition-all duration-300 border-muted/50 shadow-sm">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Phone className="h-4 w-4 text-primary" />
                            {call.date || "—"} · {call.type} · {call.duration}s
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        {call.notes && <p className="text-sm text-muted-foreground whitespace-pre-wrap">{call.notes}</p>}
                        {call.conversation?.map((entry, index) => (
                            <p className="text-sm" key={index}>
                                <strong>{entry.speaker === "doctor" ? "Doctor" : "Patient"}:</strong> {entry.message}
                            </p>
                        ))}
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}
