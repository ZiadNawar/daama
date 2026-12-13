import { Patient } from "@/types/patient";
import { Avatar, AvatarFallback } from "@/components/ui/feedback/avatar";
import { Badge } from "@/components/ui/feedback/badge";
import { Button } from "@/components/ui/primitives/button";
import { ArrowLeft, Pencil, Phone, Calendar, MapPin, User, Hash, Mail } from "lucide-react";
import { PatientClinicalSummary } from "@/components/patient/chart/header/patient-clinical-summary";
import { getStatusLabel, getStatusBadgeClassName, getStatusBadgeVariant, getEffectiveStatus } from "@/lib/utils/patient-status";

interface PatientProfileHeaderProps {
  patient: Patient;
  onBack: () => void;
  onEditPersonal: () => void;
}


/**
 * Patient header row, copied from the patient management system.
 * Daama has no avatar uploads or email sending, so those cloud-only
 * actions are replaced by Back / Edit patient.
 */
export const PatientProfileHeader: React.FC<PatientProfileHeaderProps> = ({
  patient,
  onBack,
  onEditPersonal,
}) => {
  // Calculate effective status from patient data
  const effectiveStatus = getEffectiveStatus(patient);
  const statusLabel = getStatusLabel(effectiveStatus);
  const statusVariant = getStatusBadgeVariant(effectiveStatus);
  const statusClassName = getStatusBadgeClassName(effectiveStatus);

  return (
    <>
      {/* Actions line above the patient details: Back left, Edit right. */}
      <div className="border-b border-border/50 bg-card/30">
        <div className="flex items-center justify-between px-5 pt-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={onBack}
            aria-label="Back to patients"
            className="shrink-0 gap-2 -ml-3 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Patients</span>
          </Button>
          <Button variant="outline" size="sm" onClick={onEditPersonal} className="gap-2">
            <Pencil className="h-4 w-4" />
            <span className="hidden xl:inline">Edit patient</span>
          </Button>
        </div>
        <div className="flex items-center gap-5 px-5 py-4">

        {/* Large Avatar */}
        <Avatar className="h-20 w-20 shrink-0 border-2 border-primary/20 shadow-lg">
          <AvatarFallback className="text-xl font-bold bg-primary/10 text-primary">
            {patient.info.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>

        {/* Name + Status + All Personal Info */}
        <div className="shrink-0 min-w-[300px]">
          {/* Name and Status */}
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl font-bold tracking-tight">{patient.info.name}</h1>
            <Badge variant={statusVariant} className={`text-xs font-semibold ${statusClassName}`}>
              {statusLabel}
            </Badge>
          </div>

          {/* Personal Info Grid */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
              <User className="h-3.5 w-3.5 text-primary/70" />
              <span><strong>Gender:</strong> {patient.info.gender ? patient.info.gender[0].toUpperCase() + patient.info.gender.slice(1) : "Not recorded"}</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Calendar className="h-3.5 w-3.5 text-primary/70" />
              <span><strong>DOB:</strong> {patient.info.dateOfBirth || "-"}</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <span className="text-primary/70 font-bold text-xs">AGE</span>
              <span><strong>{patient.info.age ?? "-"}</strong> years</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Phone className="h-3.5 w-3.5 text-primary/70" />
              <span>{patient.contactDetails.phone || "-"}</span>
            </div>
            {patient.externalId && patient.externalId !== patient.id && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Hash className="h-3.5 w-3.5 text-primary/70" />
                <span><strong>Ext ID:</strong> {patient.externalId}</span>
              </div>
            )}
            <div className="flex items-center gap-2 text-muted-foreground col-span-2">
              <Mail className="h-3.5 w-3.5 text-primary/70" />
              <span>{patient.contactDetails.email || "-"}</span>
            </div>
            {patient.contactDetails.address && (
              <div className="flex items-center gap-2 text-muted-foreground col-span-2">
                <MapPin className="h-3.5 w-3.5 text-primary/70" />
                <span>{patient.contactDetails.address}</span>
              </div>
            )}
          </div>
        </div>

        {/* Divider */}
        <div className="w-px h-16 bg-border/50 hidden lg:block" />

        {/* Clinical Summary - Flex to take remaining space */}
        <div className="flex-1 min-w-0 hidden lg:block">
          <PatientClinicalSummary patient={patient} />
        </div>

        </div>
      </div>

      {/* Mobile/Tablet: Clinical Summary below */}
      <div className="lg:hidden px-5 py-4 border-b border-border/30">
        <PatientClinicalSummary patient={patient} />
      </div>
    </>
  );
};
