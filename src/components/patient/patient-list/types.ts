import { Patient } from "@/types/patient";

export interface PatientListProps {
  patients: Patient[];
  onSelectPatient: (patient: Patient) => void;
  onViewProfile: (patient: Patient) => void;
  canEdit?: boolean;
  onDelete?: (patient: Patient) => void;
}

export interface PatientRowProps {
  patient: Patient;
  onSelectPatient: (patient: Patient) => void;
  onViewProfile: (patient: Patient) => void;
  canEdit: boolean;
  onDelete?: (patient: Patient) => void;
}

export interface PatientActionsProps {
  patient: Patient;
  onSelectPatient: (patient: Patient) => void;
  onViewProfile: (patient: Patient) => void;
  canEdit: boolean;
  onDelete?: (patient: Patient) => void;
  variant: "desktop" | "mobile";
}
