import { ComponentType, ReactNode, useEffect, useRef, useState } from "react";
import { PremiumTabs } from "@/components/ui/layout/premium-tabs";
import { Patient } from "@/types/patient";
import { PatientProfileHeader } from "@/components/patient/chart/patient-profile-header";
import { PatientProfileTab } from "@/components/patient/chart/tabs/profile-tab";
import { PatientMedical } from "@/components/patient/chart/tabs/medical-tab";
import { PatientVisits } from "@/components/patient/chart/tabs/visits-tab";
import { PatientDocuments } from "@/components/patient/chart/tabs/documents-tab";
import { PatientMedia } from "@/components/patient/chart/tabs/media-tab";
import { PatientCalls } from "@/components/patient/chart/tabs/calls-tab";
import { cn } from "@/utils/id";
import {
    FileText,
    Calendar,
    Image as ImageIcon,
    Phone,
    User,
} from "lucide-react";

interface PatientProfileProps {
    patient: Patient;
    appointments?: import("@/types/appointment").Appointment[];
    /** Section to open in edit mode on arrival (e.g. from the list Edit action). */
    editSection?: import("@/new-patient").PatientEditSection | null;
    onClose: () => void;
    onPatientUpdated: (patient: Patient) => void;
}

const SECTION_TABS: Record<import("@/new-patient").PatientEditSection, string> = {
    personal: "profile", contact: "profile", insurance: "profile",
    medical: "medical", vitals: "medical", visits: "visits",
};

const TabWrapper = ({ children, className }: { children: ReactNode; className?: string }) => (
    <div className={cn("p-3 md:p-6", className)}>
        {children}
    </div>
);

/**
 * Patient page, copied from the patient management system's PatientProfile
 * (inline mode) with the tabs Daama has data for. Appointments, financial,
 * correspondence, and tasks stay in the cloud system only.
 */
export function PatientProfile({ patient, appointments = [], editSection = null, onClose, onPatientUpdated }: PatientProfileProps) {
    const [activeTab, setActiveTab] = useState(
        () => localStorage.getItem(`patient_tab_${patient.id}`) || "medical"
    );
    const [editRequest, setEditRequest] = useState<{ field: string; nonce: number } | null>(null);
    const appliedEdit = useRef<string | null>(null);

    const handleTabChange = (tab: string) => {
        localStorage.setItem(`patient_tab_${patient.id}`, tab);
        setActiveTab(tab);
    };

    const FIRST_FIELD: Record<import("@/new-patient").PatientEditSection, string> = {
        personal: "name", contact: "email", insurance: "insuranceProvider",
        medical: "allergies", vitals: "height", visits: "visits",
    };

    const handleEditSection = (section: import("@/new-patient").PatientEditSection) => {
        handleTabChange(SECTION_TABS[section]);
        setEditRequest({ field: FIRST_FIELD[section], nonce: Date.now() });
    };

    useEffect(() => {
        if (!editSection) return;
        const key = `${patient.id}:${editSection}`;
        if (appliedEdit.current === key) return;
        appliedEdit.current = key;
        handleEditSection(editSection);
        // Run once per patient + requested section.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [editSection, patient.id]);

    const tabs: { value: string; label: string; icon: ComponentType<{ className?: string }>; content: ReactNode }[] = [
        {
            value: "profile",
            label: "Profile",
            icon: User,
            content: (
                <TabWrapper className="space-y-4 md:space-y-6">
                    <PatientProfileTab patient={patient} editRequest={editRequest} onPatientUpdated={onPatientUpdated} />
                </TabWrapper>
            ),
        },
        {
            value: "medical",
            label: "Medical",
            icon: FileText,
            content: (
                <TabWrapper className="space-y-4 md:space-y-6">
                    <PatientMedical patient={patient} editRequest={editRequest} onPatientUpdated={onPatientUpdated} />
                </TabWrapper>
            ),
        },
        {
            value: "visits",
            label: "Visits",
            icon: Calendar,
            content: (
                <TabWrapper>
                    <PatientVisits patient={patient} appointments={appointments.filter(a => a.patientId === patient.id)} editRequest={editRequest} onPatientUpdated={onPatientUpdated} />
                </TabWrapper>
            ),
        },
        {
            value: "documents",
            label: "Documents",
            icon: FileText,
            content: (
                <TabWrapper>
                    <PatientDocuments patient={patient} onPatientUpdated={onPatientUpdated} />
                </TabWrapper>
            ),
        },
        {
            value: "media",
            label: "Media",
            icon: ImageIcon,
            content: (
                <TabWrapper>
                    <PatientMedia patient={patient} onPatientUpdated={onPatientUpdated} />
                </TabWrapper>
            ),
        },
        {
            value: "calls",
            label: "Calls",
            icon: Phone,
            content: (
                <TabWrapper>
                    <PatientCalls patient={patient} />
                </TabWrapper>
            ),
        },
    ];

    return (
        <div className="flex flex-col h-full w-full bg-background overflow-hidden animate-fade-in">
            <PatientProfileHeader patient={patient} onBack={onClose} onEditPersonal={() => handleEditSection("personal")} />
            <div className="flex-1 overflow-y-auto px-2">
                <PremiumTabs
                    value={activeTab}
                    onValueChange={handleTabChange}
                    className="w-full"
                    listClassName="flex-nowrap overflow-x-auto scrollbar-hide"
                    tabs={tabs}
                />
            </div>
        </div>
    );
}
