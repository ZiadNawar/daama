import { OrthodonticRecord } from "@/types/patient";

/**
 * Gets the latest valid orthodontic record from a list of records.
 * 
 * Logic:
 * 1. Sorts records by date descending (newest first).
 * 2. Returns the first record that is considered "valid".
 * 3. A record is valid if it has at least one meaningful clinical field filled.
 * 4. If no valid record is found, returns the latest record (even if invalid) or null if empty.
 */
export function getLatestValidOrthodonticRecord(records: OrthodonticRecord[]): OrthodonticRecord | null {
    if (!records || records.length === 0) return null;

    // Sort by date descending
    const sortedRecords = [...records].sort((a, b) =>
        new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    // Find first valid record
    const validRecord = sortedRecords.find(isValidOrthodonticRecord);

    // Return valid record if found, otherwise the latest record (first in sorted list)
    return validRecord || sortedRecords[0];
}

/**
 * Checks if an orthodontic record has meaningful data.
 */
function isValidOrthodonticRecord(record: OrthodonticRecord): boolean {
    if (!record) return false;

    // check for critical fields
    const criticalFields = [
        record.skeletalClass,
        record.dentalOcclusionL,
        record.dentalOcclusionR,
        record.crowding,
        record.spacing,
        record.treatmentPlan
    ];

    // Returns true if at least one field has a non-empty string value
    return criticalFields.some(value => value && value.trim() !== "");
}
