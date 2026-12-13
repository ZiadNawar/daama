import { Patient } from "@/types/patient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/layout/card";
import { Button } from "@/components/ui/primitives/button";
import { Shield, Pencil } from "lucide-react";
import { getStatusLabel, getEffectiveStatus } from "@/lib/utils/patient-status";
import type { PatientEditSection } from "@/new-patient";

/** Profile sections, using the patient management system's form card layouts. Each card edits only its own fields. */
export function PatientProfileTab({ patient, onEditSection }: {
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
    const field = (label: string, value?: string | number | null) => (
        <div className="space-y-2" key={label}>
            <p className="text-sm font-medium">{label}</p>
            <p className="text-sm text-muted-foreground">{value ?? "—"}</p>
        </div>
    );

    return (
        <div className="space-y-4 md:space-y-6">
            <Card className="transition-all duration-300 border-muted/50 shadow-sm">
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle>Personal Information</CardTitle>
                        {editButton("personal", "Personal information")}
                    </div>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {field("Full Name", patient.info.name)}
                    {field("Status", getStatusLabel(getEffectiveStatus(patient)))}
                    {field("Date of Birth", patient.info.dateOfBirth)}
                    {field("Age", patient.info.age)}
                    {field("Gender", patient.info.gender ? patient.info.gender[0].toUpperCase() + patient.info.gender.slice(1) : undefined)}
                    {field("External ID", patient.externalId && patient.externalId !== patient.id ? patient.externalId : patient.id)}
                </CardContent>
            </Card>

            <Card className="transition-all duration-300 border-muted/50 shadow-sm">
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle>Contact Details</CardTitle>
                        {editButton("contact", "Contact details")}
                    </div>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {field("Email", patient.contactDetails.email)}
                        {field("Phone", patient.contactDetails.phone)}
                    </div>
                    {field("Address", patient.contactDetails.address)}
                    <div className="pt-4 border-t">
                        <h3 className="font-medium mb-4 flex items-center gap-2">
                            <Shield className="h-4 w-4" /> Emergency Contact
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {field("Name", patient.emergencyContact?.name)}
                            {field("Phone", patient.emergencyContact?.phone)}
                            {field("Relationship", patient.emergencyContact?.relationship)}
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card className="transition-all duration-300 border-muted/50 shadow-sm">
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle>Insurance Information</CardTitle>
                        {editButton("insurance", "Insurance")}
                    </div>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {field("Insurance Provider", patient.insurance?.provider)}
                    {field("Policy Number", patient.insurance?.policyNumber)}
                </CardContent>
            </Card>
        </div>
    );
}
