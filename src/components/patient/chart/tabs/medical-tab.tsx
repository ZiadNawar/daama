import { Patient } from "@/types/patient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/layout/card";
import { Badge } from "@/components/ui/feedback/badge";
import { Button } from "@/components/ui/primitives/button";
import { Pencil } from "lucide-react";
import type { PatientEditSection } from "@/new-patient";

/** Medical tab: history, vitals, medical visits, oral health and orthodontic records. */
export function PatientMedical({ patient, onEditSection }: {
    patient: Patient;
    onEditSection: (section: PatientEditSection) => void;
}) {
    const editButton = (section: PatientEditSection, label: string) => (
        <Button
            variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-foreground"
            onClick={() => onEditSection(section)} aria-label={`Edit ${label}`} title={`Edit ${label}`}
        >
            <Pencil className="h-4 w-4" />
        </Button>
    );
    const history = patient.medicalHistory;
    const vitals = patient.vitals;

    const listField = (label: string, values?: string[]) => (
        <div className="space-y-2" key={label}>
            <p className="text-sm font-medium">{label}</p>
            {values?.length ? (
                <div className="flex flex-wrap gap-1.5">
                    {values.map(value => (
                        <Badge key={value} variant="secondary" className="text-sm py-0.5 px-2">{value}</Badge>
                    ))}
                </div>
            ) : (
                <p className="text-sm text-muted-foreground italic">None recorded</p>
            )}
        </div>
    );

    const vitalsField = (label: string, value?: string) => (
        <div className="space-y-2" key={label}>
            <p className="text-sm font-medium">{label}</p>
            <p className="text-sm text-muted-foreground">{value || "—"}</p>
        </div>
    );

    return (
        <div className="space-y-4 md:space-y-6">
            <Card className="transition-all duration-300 border-muted/50 shadow-sm">
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle>Medical History</CardTitle>
                        {editButton("medical", "Medical history")}
                    </div>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {listField("Allergies", history?.allergies)}
                    {listField("Medications", history?.medications)}
                    {listField("Conditions", history?.conditions)}
                    {listField("Surgeries", history?.surgeries)}
                    {!!history?.customAttributes?.length && (
                        <div className="space-y-2 md:col-span-2">
                            <p className="text-sm font-medium">Custom Attributes</p>
                            {history.customAttributes.map(attribute => (
                                <p className="text-sm text-muted-foreground" key={attribute.id || attribute.label}>
                                    <strong>{attribute.label}:</strong> {attribute.value}
                                </p>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            <Card className="transition-all duration-300 border-muted/50 shadow-sm">
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle>Vitals{vitals?.lastUpdated ? ` (updated ${vitals.lastUpdated})` : ""}</CardTitle>
                        {editButton("vitals", "Vitals")}
                    </div>
                </CardHeader>
                <CardContent className="grid grid-cols-2 md:grid-cols-5 gap-6">
                    {vitalsField("Height", vitals?.height)}
                    {vitalsField("Weight", vitals?.weight)}
                    {vitalsField("Blood Pressure", vitals?.bloodPressure)}
                    {vitalsField("Heart Rate", vitals?.heartRate)}
                    {vitalsField("Temperature", vitals?.temperature)}
                </CardContent>
            </Card>

            {!!history?.medicalVisits?.length && (
                <Card className="transition-all duration-300 border-muted/50 shadow-sm">
                    <CardHeader>
                        <CardTitle>Medical Visits</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {history.medicalVisits.map(visit => (
                            <div key={visit.id || `${visit.date}-${visit.doctor}`} className="border-b border-border/40 pb-3 last:border-0 last:pb-0">
                                <p className="text-sm font-semibold">{visit.date || "—"} · {visit.doctor || "—"}</p>
                                {visit.reason && <p className="text-sm text-muted-foreground">Reason: {visit.reason}</p>}
                                {visit.treatment && <p className="text-sm text-muted-foreground">Treatment: {visit.treatment}</p>}
                                {visit.notes && <p className="text-sm text-muted-foreground">{visit.notes}</p>}
                                {visit.prescription && <p className="text-sm text-muted-foreground">Prescription: {visit.prescription}</p>}
                                {visit.followUp && <p className="text-sm text-muted-foreground">Follow-up: {visit.followUp}</p>}
                            </div>
                        ))}
                    </CardContent>
                </Card>
            )}

            {!!history?.oralHealthRecords?.length && (
                <Card className="transition-all duration-300 border-muted/50 shadow-sm">
                    <CardHeader>
                        <CardTitle>Oral Health Records</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {history.oralHealthRecords.map(record => (
                            <div key={record.id || record.date} className="border-b border-border/40 pb-3 last:border-0 last:pb-0">
                                <p className="text-sm font-semibold">
                                    {record.date || "—"} · {record.provider || "—"} · DPSI {record.dpsiIndex || "—"}
                                </p>
                                <div className="flex flex-wrap gap-1.5 mt-2">
                                    {Object.entries(record.sextants ?? {}).filter(([, value]) => value).map(([sextant, value]) => (
                                        <Badge key={sextant} variant="secondary" className="text-sm py-0.5 px-2">
                                            {sextant.toUpperCase()}: {value}
                                        </Badge>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            )}

            {!!history?.orthodonticRecords?.length && (
                <Card className="transition-all duration-300 border-muted/50 shadow-sm">
                    <CardHeader>
                        <CardTitle>Orthodontic Records</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {history.orthodonticRecords.map(record => {
                            const fields = [
                                record.skeletalClass && `Skeletal Class: ${record.skeletalClass}`,
                                record.dentalOcclusionL && `Dental Occlusion L: ${record.dentalOcclusionL}`,
                                record.dentalOcclusionR && `Dental Occlusion R: ${record.dentalOcclusionR}`,
                                record.cuspidOcclusionL && `Cuspid Occlusion L: ${record.cuspidOcclusionL}`,
                                record.cuspidOcclusionR && `Cuspid Occlusion R: ${record.cuspidOcclusionR}`,
                                record.crossbite && `Crossbite: ${record.crossbite}`,
                                record.sissorbite && `Scissorbite: ${record.sissorbite}`,
                                record.crowding && `Crowding: ${record.crowding}`,
                                record.spacing && `Spacing: ${record.spacing}`,
                                record.compression && `Compression: ${record.compression}`,
                                record.spaceProblem && `Space Problem: ${record.spaceProblem}`,
                                record.sob && `SOB: ${record.sob}`,
                                record.vob && `VOB: ${record.vob}`,
                                record.habits && `Habits: ${record.habits}`,
                            ].filter(Boolean) as string[];
                            return (
                                <div key={record.id || record.date} className="border-b border-border/40 pb-3 last:border-0 last:pb-0">
                                    <p className="text-sm font-semibold">
                                        {record.date || "—"}
                                        {record.treatmentComplete && " · Treatment complete"}
                                    </p>
                                    <div className="flex flex-wrap gap-1.5 mt-2">
                                        {fields.map(field => (
                                            <Badge key={field} variant="secondary" className="text-sm py-0.5 px-2">{field}</Badge>
                                        ))}
                                    </div>
                                    {record.treatmentPlan && (
                                        <p className="text-sm text-muted-foreground mt-2 whitespace-pre-wrap">{record.treatmentPlan}</p>
                                    )}
                                </div>
                            );
                        })}
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
