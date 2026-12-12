import { Patient } from "@/types/patient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/layout/card";
import { Image as ImageIcon } from "lucide-react";

/** Media stored as data only (metadata); Daama keeps no image files. */
export function PatientMedia({ patient }: { patient: Patient }) {
    const media = patient.media ?? [];

    if (!media.length) {
        return <p className="text-muted-foreground italic">No media recorded yet.</p>;
    }

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {media.map((item, index) => (
                <Card key={item.id ?? index} className="transition-all duration-300 border-muted/50 shadow-sm">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <ImageIcon className="h-4 w-4 text-primary" />
                            {item.date || "—"}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        <p className="text-sm text-muted-foreground">{item.doctorComment || "—"}</p>
                        <p className="text-sm text-muted-foreground">{item.images?.length ?? 0} images</p>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}
