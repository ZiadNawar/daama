import { Patient } from "@/types/patient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/layout/card";
import { FileText } from "lucide-react";

/** Documents stored as data only (metadata); Daama keeps no files. */
export function PatientDocuments({ patient }: { patient: Patient }) {
    const documents = patient.documents ?? [];

    if (!documents.length) {
        return <p className="text-muted-foreground italic">No documents recorded yet.</p>;
    }

    return (
        <Card className="transition-all duration-300 border-muted/50 shadow-sm">
            <CardHeader>
                <CardTitle>Documents</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {documents.map(document => (
                    <div key={document.id || document.name} className="flex items-start gap-3 border-b border-border/40 pb-3 last:border-0 last:pb-0">
                        <FileText className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                        <div className="min-w-0">
                            <p className="text-sm font-semibold truncate">
                                {document.url ? (
                                    <a href={document.url} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                                        {document.name}
                                    </a>
                                ) : document.name}
                            </p>
                            <p className="text-sm text-muted-foreground">
                                {[document.type, document.date, document.uploadedByName || document.uploadedBy]
                                    .filter(Boolean).join(" · ") || "—"}
                            </p>
                            {document.comments && (
                                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{document.comments}</p>
                            )}
                        </div>
                    </div>
                ))}
            </CardContent>
        </Card>
    );
}
