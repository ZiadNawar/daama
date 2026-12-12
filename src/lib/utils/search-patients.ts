import { Patient } from "@/types/patient";

/**
 * Filters a list of patients based on a search query.
 * Matches against patient name, externalId, and email.
 * 
 * @param patients The list of patients to search through
 * @param searchQuery The search string
 * @returns Filtered list of patients
 */
export function searchPatients(patients: Patient[], searchQuery: string): Patient[] {
  if (!searchQuery) return patients;
  
  const normalized = searchQuery.trim().toLowerCase();
  if (!normalized) return patients;

  return patients.filter((patient) => {
    const nameMatch = patient.info.name.toLowerCase().includes(normalized);
    const externalIdMatch = patient.externalId?.toLowerCase().includes(normalized);
    const emailMatch = patient.contactDetails?.email?.toLowerCase().includes(normalized);
    const phoneMatch = patient.contactDetails?.phone?.toLowerCase().includes(normalized);

    return nameMatch || externalIdMatch || emailMatch || phoneMatch;
  });
}
