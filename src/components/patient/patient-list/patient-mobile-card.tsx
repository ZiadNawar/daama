import { Phone, Calendar, Activity } from "lucide-react";
import { PatientRowProps } from "./types";
import { PatientAvatar } from "./patient-avatar";
import { PatientStatusBadge } from "./patient-status-badge";
import { PatientActions } from "./patient-actions";

export function PatientMobileCard({
  patient,
  onSelectPatient,
  onViewProfile,
  canEdit,
  onDelete,
}: PatientRowProps) {
  return (
    <div
      className="md:hidden border border-border/50 rounded-xl p-4 mb-3 bg-card hover:bg-accent/5 hover:shadow-md transition-all duration-200 active:scale-[0.99]"
      onClick={() => onViewProfile(patient)}
    >
      <div className="flex items-start gap-3 mb-3">
        <PatientAvatar patient={patient} size="md" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-sm text-foreground truncate leading-tight">
            {patient.info?.name || "Unknown"}
          </p>
          <p className="text-xs text-muted-foreground truncate mt-0.5">
            {patient.condition || "—"}
          </p>
          <div className="mt-1.5">
            <PatientStatusBadge patient={patient} className="px-1.5" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-muted-foreground bg-muted/20 p-2.5 rounded-lg mb-3">
        <div className="flex items-center gap-1.5">
          <Phone className="h-3 w-3 shrink-0 opacity-60" />
          <span className="truncate">{patient.contactDetails?.phone || "—"}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Activity className="h-3 w-3 shrink-0 opacity-60" />
          <span className="truncate">Age: {patient.info?.age ?? "—"}</span>
        </div>
        <div className="flex items-center gap-1.5 col-span-2">
          <Calendar className="h-3 w-3 shrink-0 opacity-60" />
          <span className="truncate">Last visit: {patient.lastVisit || "—"}</span>
        </div>
      </div>

      <PatientActions
        patient={patient}
        onSelectPatient={onSelectPatient}
        onViewProfile={onViewProfile}
        canEdit={canEdit}
        onDelete={onDelete}
        variant="mobile"
      />
    </div>
  );
}
