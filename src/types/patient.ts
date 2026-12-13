// Clinical workflow status stages
export type PatientStatus =
  | "awaiting-diagnosis"      // No diagnosis yet
  | "awaiting-treatment-plan" // Has diagnosis, no treatment plan
  | "in-treatment"            // Has treatment plan, ongoing check-ups
  | "treatment-complete"      // Treatment finished
  | "inactive";               // Patient no longer active

// Status display labels and colors
export const PATIENT_STATUS_CONFIG: Record<PatientStatus, { label: string; color: string }> = {
  "awaiting-diagnosis": { label: "Awaiting Diagnosis", color: "warning" },
  "awaiting-treatment-plan": { label: "Awaiting Treatment Plan", color: "warning" },
  "in-treatment": { label: "In Treatment", color: "default" },
  "treatment-complete": { label: "Treatment Complete", color: "success" },
  "inactive": { label: "Inactive", color: "secondary" },
};
export type CallType = "incoming" | "outgoing";
export type ConversationSpeaker = "patient" | "doctor";

export interface CustomAttribute {
  id: string;
  label: string;
  value: string;
}

export interface MedicalVisit {
  id: string;
  date: string;
  reason: string;
  treatment: string;
  notes: string;
  prescription?: string;
  doctor: string;
  followUp?: string;
}

export interface OralHealthRecord {
  id: string;
  date: string;
  provider: string;
  dpsiIndex: string;
  sextants: {
    s1: string;
    s2: string;
    s3: string;
    s4: string;
    s5: string;
    s6: string;
  };
  pictureUrl?: string;
}

export interface OrthodonticRecord {
  id: string;
  date: string;
  sob: string;
  vob: string;
  skeletalClass: string;
  dentalOcclusionL: string;
  dentalOcclusionR: string;
  cuspidOcclusionL: string;
  cuspidOcclusionR: string;
  crowding: string;
  spacing: string;
  compression: string;
  spaceProblem: string;
  crossbite: string;
  sissorbite: string;
  habits: string;
  treatmentPlan: string;
  treatmentComplete?: boolean;      // Mark when treatment is done
  treatmentCompletedAt?: string;    // Timestamp when completed
}

export interface MedicalHistory {
  allergies: string[];
  medications: string[];
  conditions: string[];
  surgeries: string[];
  customAttributes?: CustomAttribute[];
  medicalVisits?: MedicalVisit[];
  oralHealthRecords?: OralHealthRecord[];
  orthodonticRecords?: OrthodonticRecord[];
}

export interface EmergencyContact {
  name: string;
  phone: string;
  relationship: string;
}

export interface InsuranceInfo {
  provider: string;
  policyNumber: string;
  coveragePercent?: number; // 0–100
}

export interface Vitals {
  height: string;
  weight: string;
  bloodPressure: string;
  heartRate: string;
  temperature: string;
  lastUpdated: string;
}

export interface CallConversationEntry {
  timestamp: string;
  speaker: ConversationSpeaker;
  message: string;
}

export interface CallHistoryEntry {
  id: string;
  date: string;
  duration: number;
  type: CallType;
  notes: string;
  conversation: CallConversationEntry[];
}

export interface ContactDetails {
  phone: string;
  email: string;
  address: string;
}

export interface UserInformation {
  name: string;
  role: string;
  dateOfBirth: string;
  gender: string;
  age: number;
  avatar: string;
}

export interface MedicalVisitHistory {
  id: string;
  date: string;
  doctor: string;
  diagnosis: string; // References OrthodonticRecord.id or legacy enum value
  clinicalNotes: string;
  nextAppointment: string;
  appointmentId?: string; // Links back to the source Appointment when auto-created
}

export interface Patient {
  id: string;
  externalId?: string;
  info: Pick<UserInformation, "name"> & Partial<Pick<UserInformation, "age" | "avatar" | "dateOfBirth" | "gender">>;
  contactDetails: Partial<Pick<ContactDetails, "email" | "phone" | "address">>;
  emergencyContact?: Partial<EmergencyContact>;
  insurance?: Partial<InsuranceInfo>;
  condition?: string;
  lastVisit?: string;
  status?: PatientStatus;
  medicalHistory?: MedicalHistory;
  medicalVisitHistory?: MedicalVisitHistory[];
  vitals?: Vitals;
  callHistory?: CallHistoryEntry[];
  documents?: DocumentRecord[];
  media?: MediaRecord[];
}

export interface PatientChart extends Patient {
  id: string;
  externalId?: string;
  info: UserInformation;
  contactDetails: ContactDetails;
  condition: string;
  lastVisit: string;
  status: PatientStatus;
  emergencyContact: EmergencyContact;
  insurance: InsuranceInfo;
  medicalHistory: MedicalHistory;
  medicalVisitHistory: MedicalVisitHistory[];
  vitals: Vitals;
  callHistory: CallHistoryEntry[];
  customTableData?: Record<string, any[]>; // Custom table records keyed by tableId
  documents?: DocumentRecord[];
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
}

export interface MediaRecord {
  id?: string;
  date: string;
  doctorComment: string;
  images: (string | undefined)[];
}

export interface DocumentRecord {
  id: string;
  name: string;
  url: string;
  type: string;
  size: number;
  date: string;
  uploadedBy: string;
  uploadedByName?: string;
  comments?: string;
  createdAt?: string;
  updatedAt?: string;
}
