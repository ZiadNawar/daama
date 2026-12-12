import { Patient } from "@/types/patient";
import { getLatestValidOrthodonticRecord } from "@/lib/patient/ortho-utils";
import { Badge } from "@/components/ui/feedback/badge";
import { Card, CardContent } from "@/components/ui/layout/card";
import { Activity, ClipboardList, Calendar, Stethoscope } from "lucide-react";

interface PatientClinicalSummaryProps {
    patient: Patient;
}

/**
 * Clinical summary showing diagnosis, treatment plan, and latest check-up as cards.
 * Copied from the patient management system; Daama shows the cards without dialogs.
 */
export function PatientClinicalSummary({ patient }: PatientClinicalSummaryProps) {
    const orthodonticRecords = patient.medicalHistory?.orthodonticRecords ?? [];
    const checkups = patient.medicalVisitHistory ?? [];

    // Get latest diagnosis (most recent valid orthodontic record)
    const latestDiagnosis = getLatestValidOrthodonticRecord(orthodonticRecords);

    // Get latest check-up (most recent visit)
    const latestCheckup = checkups.length > 0
        ? [...checkups].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0]
        : null;

    // Extract filled diagnosis fields (only show non-empty values)
    const diagnosisFields = latestDiagnosis
        ? [
            latestDiagnosis.skeletalClass && { label: "Skeletal Class", value: latestDiagnosis.skeletalClass },
            latestDiagnosis.dentalOcclusionL && { label: "Dental Occlusion L", value: latestDiagnosis.dentalOcclusionL },
            latestDiagnosis.dentalOcclusionR && { label: "Dental Occlusion R", value: latestDiagnosis.dentalOcclusionR },
            latestDiagnosis.cuspidOcclusionL && { label: "Cuspid Occlusion L", value: latestDiagnosis.cuspidOcclusionL },
            latestDiagnosis.cuspidOcclusionR && { label: "Cuspid Occlusion R", value: latestDiagnosis.cuspidOcclusionR },
            latestDiagnosis.crossbite && { label: "Crossbite", value: latestDiagnosis.crossbite },
            latestDiagnosis.sissorbite && { label: "Scissorbite", value: latestDiagnosis.sissorbite },
            latestDiagnosis.crowding && { label: "Crowding", value: latestDiagnosis.crowding },
            latestDiagnosis.spacing && { label: "Spacing", value: latestDiagnosis.spacing },
            latestDiagnosis.compression && { label: "Compression", value: latestDiagnosis.compression },
            latestDiagnosis.spaceProblem && { label: "Space Problem", value: latestDiagnosis.spaceProblem },
            latestDiagnosis.sob && { label: "SOB", value: latestDiagnosis.sob },
            latestDiagnosis.vob && { label: "VOB", value: latestDiagnosis.vob },
            latestDiagnosis.habits && { label: "Habits", value: latestDiagnosis.habits },
        ].filter(Boolean) as { label: string; value: string }[]
        : [];

    const treatmentPlan = latestDiagnosis?.treatmentPlan;

    // If nothing to show, don't render
    if (!latestDiagnosis && !latestCheckup) {
        return null;
    }

    return (
        <div className="flex flex-col lg:flex-row gap-3 w-full">
            {/* Diagnosis Card */}
            {latestDiagnosis && (
                <Card className="flex-1 bg-muted/30 border-muted/50">
                    <CardContent className="p-3">
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                                <Activity className="h-4 w-4 text-primary" />
                                <span className="text-sm font-semibold">Diagnosis</span>
                            </div>
                            <Badge variant="outline" className="text-xs">
                                {new Date(latestDiagnosis.date).toLocaleDateString()}
                            </Badge>
                        </div>
                        {diagnosisFields.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                                {diagnosisFields.slice(0, 3).map((field) => (
                                    <Badge key={field.label} variant="secondary" className="text-sm py-0.5 px-2">
                                        {field.label}: {field.value}
                                    </Badge>
                                ))}
                                {diagnosisFields.length > 3 && (
                                    <Badge variant="outline" className="text-sm py-0.5 px-2 text-muted-foreground">
                                        +{diagnosisFields.length - 3} more
                                    </Badge>
                                )}
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground italic">No diagnosis details filled</p>
                        )}
                    </CardContent>
                </Card>
            )}

            {/* Treatment Plan Card */}
            {treatmentPlan && (
                <Card className="flex-1 bg-muted/30 border-muted/50">
                    <CardContent className="p-3">
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                                <Stethoscope className="h-4 w-4 text-primary" />
                                <span className="text-sm font-semibold">Treatment Plan</span>
                            </div>
                        </div>
                        <p className="text-sm line-clamp-2">{treatmentPlan}</p>
                    </CardContent>
                </Card>
            )}

            {/* Last Check-up Card */}
            {latestCheckup && (
                <Card className="flex-1 bg-muted/30 border-muted/50">
                    <CardContent className="p-3">
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                                <ClipboardList className="h-4 w-4 text-primary" />
                                <span className="text-sm font-semibold">Last Check-up</span>
                            </div>
                            <Badge variant="outline" className="text-xs">
                                {new Date(latestCheckup.date).toLocaleDateString()}
                            </Badge>
                        </div>
                        {latestCheckup.clinicalNotes && (
                            <p className="text-sm line-clamp-2 mb-1">{latestCheckup.clinicalNotes}</p>
                        )}
                        {latestCheckup.nextAppointment && (
                            <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                <Calendar className="h-3 w-3" />
                                <span>Next: {latestCheckup.nextAppointment}</span>
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
