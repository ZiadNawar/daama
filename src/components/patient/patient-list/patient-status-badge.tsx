import { Badge } from "@/components/ui/feedback/badge";
import { Patient } from "@/types/patient";
import { getEffectiveStatus, getStatusLabel, getStatusBadgeClassName, getStatusBadgeVariant } from "@/lib/utils/patient-status";

interface PatientStatusBadgeProps {
  patient: Patient;
  className?: string;
}

export function PatientStatusBadge({ patient, className = "" }: PatientStatusBadgeProps) {
  const effectiveStatus = getEffectiveStatus(patient);
  const statusLabel = getStatusLabel(effectiveStatus);
  const statusVariant = getStatusBadgeVariant(effectiveStatus);
  const statusClassName = getStatusBadgeClassName(effectiveStatus);

  return (
    <Badge
      variant={statusVariant as any}
      className={`text-[10px] uppercase font-bold h-auto tracking-wider ${statusClassName} ${className}`}
    >
      {statusLabel}
    </Badge>
  );
}
