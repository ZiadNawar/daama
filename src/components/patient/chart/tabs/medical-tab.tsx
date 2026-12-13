import { Patient } from "@/types/patient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/layout/card";
import { Badge } from "@/components/ui/feedback/badge";
import { updatePatient, type PatientRegistration } from "@/directory-api";
import { InlineField, ListInlineField } from "@/components/patient/chart/inline-field";
import { registrationFromPatient } from "@/new-patient";

/** Medical tab: per-field in-place editing for history lists and vitals. */
export function PatientMedical({ patient, editRequest, onPatientUpdated }: {
    patient: Patient;
    editRequest: { field: string; nonce: number } | null;
    onPatientUpdated: (patient: Patient) => void;
}) {
    const history = patient.medicalHistory;
    const vitals = patient.vitals;

    const save = async (apply: (registration: PatientRegistration) => void) => {
        const registration = registrationFromPatient(patient);
        apply(registration);
        onPatientUpdated(await updatePatient(patient.id, registration));
    };

    const historyField = (label: string, key: "allergies" | "medications" | "conditions" | "surgeries") => (
        <ListInlineField
            key={`${key}-${editRequest?.nonce ?? 0}`}
            autoEdit={editRequest?.field === key}
            label={label}
            values={history?.[key] ?? []}
            onSave={async values => save(reg => {
                reg.chart.medical_history = {
                    ...((reg.chart.medical_history as Record<string, unknown> | undefined) ?? {}),
                    [key]: values,
                };
            })}
        />
    );

    const vitalsField = (label: string, key: "height" | "weight" | "blood_pressure" | "heart_rate" | "temperature", value?: string) => (
        <InlineField
            key={`${key}-${editRequest?.nonce ?? 0}`}
            autoEdit={editRequest?.field === key}
            label={label}
            value={value ?? ""}
            onSave={async next => save(reg => {
                reg.chart.vitals = {
                    ...((reg.chart.vitals as Record<string, unknown> | undefined) ?? {}),
                    [key]: next,
                    last_updated: (reg.chart.vitals as Record<string, unknown> | undefined)?.last_updated as string || new Date().toISOString().slice(0, 10),
                };
            })}
        />
    );

    return (
        <div className="space-y-4 md:space-y-6">
            <Card className="transition-all duration-300 border-muted/50 shadow-sm">
                <CardHeader>
                    <CardTitle>Medical History</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {historyField("Allergies", "allergies")}
                    {historyField("Medications", "medications")}
                    {historyField("Conditions", "conditions")}
                    {historyField("Surgeries", "surgeries")}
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
                    <CardTitle>Vitals{vitals?.lastUpdated ? ` (updated ${vitals.lastUpdated})` : ""}</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 md:grid-cols-5 gap-6">
                    {vitalsField("Height", "height", vitals?.height)}
                    {vitalsField("Weight", "weight", vitals?.weight)}
                    {vitalsField("Blood Pressure", "blood_pressure", vitals?.bloodPressure)}
                    {vitalsField("Heart Rate", "heart_rate", vitals?.heartRate)}
                    {vitalsField("Temperature", "temperature", vitals?.temperature)}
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
