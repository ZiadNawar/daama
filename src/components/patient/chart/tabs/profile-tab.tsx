import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Patient } from "@/types/patient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/layout/card";
import { Button } from "@/components/ui/primitives/button";
import { Shield, Pencil } from "lucide-react";
import { getStatusLabel, getEffectiveStatus } from "@/lib/utils/patient-status";
import { updatePatient } from "@/directory-api";
import {
    PersonalFields, ContactFields, InsuranceFields,
    applyPatientSection, registrationFromPatient, type PatientEditSection,
} from "@/new-patient";

export interface EditSignal { section: PatientEditSection; nonce: number }

/**
 * Profile sections with in-place editing: each card's pencil turns
 * that card into its own form; saving writes only that section.
 */
export function PatientProfileTab({ patient, editSignal, onPatientUpdated }: {
    patient: Patient;
    editSignal: EditSignal | null;
    onPatientUpdated: (patient: Patient) => void;
}) {
    const [editingSection, setEditingSection] = useState<Exclude<PatientEditSection, "visits"> | null>(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [dateOfBirth, setDateOfBirth] = useState(patient.info.dateOfBirth ?? "");

    useEffect(() => {
        if (editSignal && (editSignal.section === "personal" || editSignal.section === "contact" || editSignal.section === "insurance")) {
            setEditingSection(editSignal.section);
            setDateOfBirth(patient.info.dateOfBirth ?? "");
            setError("");
        }
        // editSignal.nonce is the trigger; patient identity is stable here.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [editSignal?.nonce]);

    async function saveSection(event: FormEvent<HTMLFormElement>, section: Exclude<PatientEditSection, "visits">) {
        event.preventDefault();
        if (saving) return;
        const registration = registrationFromPatient(patient);
        applyPatientSection(registration, patient, section, new FormData(event.currentTarget));
        setSaving(true);
        setError("");
        try {
            onPatientUpdated(await updatePatient(patient.id, registration));
            setEditingSection(null);
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not save the patient.");
        } finally {
            setSaving(false);
        }
    }

    const field = (label: string, value?: string | number | null) => (
        <div className="space-y-2" key={label}>
            <p className="text-sm font-medium">{label}</p>
            <p className="text-sm text-muted-foreground">{value ?? "—"}</p>
        </div>
    );

    const card = (
        title: ReactNode,
        section: Exclude<PatientEditSection, "visits">,
        view: ReactNode,
        editor: ReactNode,
    ) => (
        <Card key={section} className="transition-all duration-300 border-muted/50 shadow-sm">
            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle>{title}</CardTitle>
                    {editingSection !== section && (
                        <Button
                            variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-foreground"
                            onClick={() => { setEditingSection(section); setDateOfBirth(patient.info.dateOfBirth ?? ""); setError(""); }}
                            aria-label={`Edit ${title}`} title={`Edit ${title}`}
                        >
                            <Pencil className="h-4 w-4" />
                        </Button>
                    )}
                </div>
            </CardHeader>
            <CardContent>
                {editingSection === section ? (
                    <form className="registration" onSubmit={event => saveSection(event, section)} autoComplete="off">
                        {editor}
                        {error && <p role="alert">{error}</p>}
                        <div className="form-actions">
                            <Button type="button" variant="outline" size="sm" disabled={saving} onClick={() => setEditingSection(null)}>Cancel</Button>
                            <Button type="submit" size="sm" disabled={saving}>{saving ? "Saving…" : "Save changes"}</Button>
                        </div>
                    </form>
                ) : view}
            </CardContent>
        </Card>
    );

    return (
        <div className="space-y-4 md:space-y-6">
            {card(
                "Personal Information",
                "personal",
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {field("Full Name", patient.info.name)}
                    {field("Status", getStatusLabel(getEffectiveStatus(patient)))}
                    {field("Date of Birth", patient.info.dateOfBirth)}
                    {field("Age", patient.info.age)}
                    {field("Gender", patient.info.gender ? patient.info.gender[0].toUpperCase() + patient.info.gender.slice(1) : undefined)}
                    {field("External ID", patient.externalId && patient.externalId !== patient.id ? patient.externalId : patient.id)}
                </div>,
                <PersonalFields patient={patient} dateOfBirth={dateOfBirth} onDateOfBirthChange={setDateOfBirth} />,
            )}

            {card(
                "Contact Details",
                "contact",
                <div className="space-y-6">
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
                </div>,
                <>
                    <ContactFields patient={patient} />
                    <p className="text-[0.8rem] text-muted-foreground">Emergency contact is part of Contact details.</p>
                </>,
            )}

            {card(
                "Insurance Information",
                "insurance",
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {field("Insurance Provider", patient.insurance?.provider)}
                    {field("Policy Number", patient.insurance?.policyNumber)}
                </div>,
                <InsuranceFields patient={patient} />,
            )}
        </div>
    );
}
