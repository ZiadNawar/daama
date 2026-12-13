import { Patient } from "@/types/patient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/layout/card";
import { Shield } from "lucide-react";
import { getStatusLabel, getEffectiveStatus } from "@/lib/utils/patient-status";
import { updatePatient, type PatientRegistration } from "@/directory-api";
import { InlineField } from "@/components/patient/chart/inline-field";
import { PATIENT_STATUS_CONFIG } from "@/types/patient";
import { ageFromDateOfBirth, registrationFromPatient } from "@/new-patient";

/**
 * Profile sections with per-field in-place editing: the pencil next
 * to a field (e.g. Gender) edits just that field.
 */
export function PatientProfileTab({ patient, editRequest, onPatientUpdated }: {
    patient: Patient;
    /** Field to open in edit mode (header/list Edit actions). */
    editRequest: { field: string; nonce: number } | null;
    onPatientUpdated: (patient: Patient) => void;
}) {
    const save = async (apply: (registration: PatientRegistration) => void) => {
        const registration = registrationFromPatient(patient);
        apply(registration);
        onPatientUpdated(await updatePatient(patient.id, registration));
    };

    const genderLabel = patient.info.gender
        ? patient.info.gender[0].toUpperCase() + patient.info.gender.slice(1)
        : "Not recorded";

    return (
        <div className="space-y-4 md:space-y-6">
            <Card className="transition-all duration-300 border-muted/50 shadow-sm">
                <CardHeader>
                    <CardTitle>Personal Information</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <InlineField
                        key={`name-${editRequest?.nonce ?? 0}`}
                        label="Full Name" value={patient.info.name} required autoEdit={editRequest?.field === "name"}
                        onSave={async value => { if (value) await save(reg => { reg.name = value; }); }}
                    />
                    <InlineField
                        label="Status" type="select" value={patient.status ?? ""}
                        displayValue={getStatusLabel(getEffectiveStatus(patient))}
                        options={[
                            { value: "", label: "Not recorded" },
                            ...Object.entries(PATIENT_STATUS_CONFIG).map(([value, { label }]) => ({ value, label })),
                        ]}
                        onSave={async value => save(reg => { reg.status = (value || null) as PatientRegistration["status"]; })}
                    />
                    <InlineField
                        label="Date of Birth" type="date" value={patient.info.dateOfBirth ?? ""}
                        onSave={async value => save(reg => {
                            reg.date_of_birth = value || null;
                            reg.age = value ? ageFromDateOfBirth(value) : reg.age;
                        })}
                    />
                    <InlineField
                        label="Age" readOnly value={patient.info.age?.toString() ?? ""}
                        displayValue={patient.info.age !== undefined ? `${patient.info.age} years` : undefined}
                    />
                    <InlineField
                        label="Gender" type="select" value={patient.info.gender ?? ""} displayValue={genderLabel}
                        options={[
                            { value: "", label: "Not recorded" },
                            { value: "male", label: "Male" },
                            { value: "female", label: "Female" },
                        ]}
                        onSave={async value => save(reg => { reg.gender = (value || null) as PatientRegistration["gender"]; })}
                    />
                    <InlineField
                        label="External ID" value={patient.externalId && patient.externalId !== patient.id ? patient.externalId : ""}
                        displayValue={patient.externalId && patient.externalId !== patient.id ? undefined : patient.id}
                        onSave={async value => save(reg => { reg.external_id = value || null; })}
                    />
                </CardContent>
            </Card>

            <Card className="transition-all duration-300 border-muted/50 shadow-sm">
                <CardHeader>
                    <CardTitle>Contact Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <InlineField
                            label="Email" type="email" value={patient.contactDetails.email ?? ""}
                            onSave={async value => save(reg => { reg.email = value || null; })}
                        />
                        <InlineField
                            label="Phone" type="tel" value={patient.contactDetails.phone ?? ""}
                            onSave={async value => save(reg => { reg.phone = value || null; })}
                        />
                    </div>
                    <InlineField
                        label="Address" type="textarea" value={patient.contactDetails.address ?? ""}
                        onSave={async value => save(reg => { reg.address = value || null; })}
                    />
                    <div className="pt-4 border-t">
                        <h3 className="font-medium mb-4 flex items-center gap-2">
                            <Shield className="h-4 w-4" /> Emergency Contact
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <InlineField
                                label="Name" value={patient.emergencyContact?.name ?? ""}
                                onSave={async value => save(reg => { reg.emergency_contact_name = value || null; })}
                            />
                            <InlineField
                                label="Phone" type="tel" value={patient.emergencyContact?.phone ?? ""}
                                onSave={async value => save(reg => { reg.emergency_contact_phone = value || null; })}
                            />
                            <InlineField
                                label="Relationship" value={patient.emergencyContact?.relationship ?? ""}
                                onSave={async value => save(reg => { reg.emergency_contact_relationship = value || null; })}
                            />
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card className="transition-all duration-300 border-muted/50 shadow-sm">
                <CardHeader>
                    <CardTitle>Insurance Information</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <InlineField
                        label="Insurance Provider" value={patient.insurance?.provider ?? ""}
                        onSave={async value => save(reg => { reg.insurance_provider = value || null; })}
                    />
                    <InlineField
                        label="Policy Number" value={patient.insurance?.policyNumber ?? ""}
                        onSave={async value => save(reg => { reg.insurance_policy_number = value || null; })}
                    />
                </CardContent>
            </Card>
        </div>
    );
}
