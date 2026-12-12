import { Patient, PatientStatus } from "@/types/patient";

// Valid status values
const VALID_STATUSES: PatientStatus[] = [
    "awaiting-diagnosis",
    "awaiting-treatment-plan",
    "in-treatment",
    "treatment-complete",
    "inactive",
];

/**
 * Check if a status is a valid PatientStatus
 */
export function isValidStatus(status: string): status is PatientStatus {
    return VALID_STATUSES.includes(status as PatientStatus);
}

/**
 * Calculate patient clinical status based on their records
 * Used when status is not set or is a legacy value
 */
export function calculatePatientStatus(patient: Patient): PatientStatus {
    const orthodonticRecords = patient.medicalHistory?.orthodonticRecords ?? [];

    // No diagnosis records yet
    if (orthodonticRecords.length === 0) {
        return "awaiting-diagnosis";
    }

    // Get the latest record (most recent diagnosis/treatment)
    const latestRecord = orthodonticRecords[orthodonticRecords.length - 1];

    // Check if treatment is marked complete
    if (latestRecord.treatmentComplete) {
        return "treatment-complete";
    }

    // Has diagnosis but no treatment plan
    if (!latestRecord.treatmentPlan || latestRecord.treatmentPlan.trim() === "") {
        return "awaiting-treatment-plan";
    }

    // Has treatment plan, currently in treatment
    return "in-treatment";
}

/**
 * Get the effective status for a patient
 * If stored status is valid, use it. Otherwise, calculate from patient data.
 */
export function getEffectiveStatus(patient: Patient): PatientStatus {
    // If stored status is valid (not legacy "active"/"inactive" from old system), use it
    if (patient.status && isValidStatus(patient.status)) {
        return patient.status;
    }

    // Calculate from patient data
    return calculatePatientStatus(patient);
}

/**
 * Get user-friendly display label for patient status
 */
export function getStatusLabel(status: PatientStatus | string): string {
    const labels: Record<string, string> = {
        "awaiting-diagnosis": "Awaiting Diagnosis",
        "awaiting-treatment-plan": "Awaiting Treatment Plan",
        "in-treatment": "In Treatment",
        "treatment-complete": "Treatment Complete",
        "inactive": "Inactive",
        // Legacy status handling
        "active": "Active",
    };
    return labels[status] || status;
}

/**
 * Get badge variant for patient status
 */
export function getStatusBadgeVariant(status: PatientStatus | string): "default" | "secondary" | "destructive" | "outline" {
    switch (status) {
        case "in-treatment":
        case "active": // Legacy
            return "default";
        case "treatment-complete":
            return "default";
        case "awaiting-diagnosis":
        case "awaiting-treatment-plan":
            return "secondary";
        case "inactive":
            return "secondary";
        default:
            return "secondary";
    }
}

/**
 * Get custom className for status badge styling
 */
export function getStatusBadgeClassName(status: PatientStatus | string): string {
    switch (status) {
        case "treatment-complete":
            return "bg-green-500/20 text-green-400 border-green-500/30";
        case "in-treatment":
        case "active": // Legacy - treat as in-treatment
            return "bg-blue-500/20 text-blue-400 border-blue-500/30";
        case "awaiting-diagnosis":
        case "awaiting-treatment-plan":
            return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30";
        case "inactive":
            return "bg-gray-500/20 text-gray-400 border-gray-500/30";
        default:
            return "";
    }
}
