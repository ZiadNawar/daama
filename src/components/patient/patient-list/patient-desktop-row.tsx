import { Phone, Calendar } from "lucide-react";
import { PatientRowProps } from "./types";
import { PatientAvatar } from "./patient-avatar";
import { PatientStatusBadge } from "./patient-status-badge";
import { PatientActions } from "./patient-actions";

export function PatientDesktopRow({
  patient,
  onSelectPatient,
  onViewProfile,
  canEdit,
  onDelete,
}: PatientRowProps) {
  return (
    <div
      className="hidden md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.6fr)_minmax(0,1fr)_auto] gap-4 items-center px-4 py-3 border-b border-border/40 hover:bg-accent/5 hover:shadow-sm transition-all duration-200 group cursor-pointer"
      onClick={() => onViewProfile(patient)}
    >
      <div className="flex items-center gap-3 min-w-0">
        <PatientAvatar patient={patient} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-sm text-foreground truncate leading-tight">
            {patient.info?.name || "Unknown"}
          </p>
          <p className="text-xs text-muted-foreground truncate mt-0.5 lg:hidden">
            {patient.condition || "—"}
          </p>
        </div>
      </div>

      <p className="hidden lg:block text-sm text-muted-foreground truncate">
        {patient.condition || "—"}
      </p>

      <div className="flex items-center gap-1.5 text-sm text-muted-foreground min-w-0">
        <Phone className="h-3.5 w-3.5 shrink-0 opacity-60" />
        <span className="truncate">{patient.contactDetails?.phone || "—"}</span>
      </div>

      <div className="hidden lg:flex items-center gap-1.5 text-sm text-muted-foreground min-w-0">
        <Calendar className="h-3.5 w-3.5 shrink-0 opacity-60" />
        <span className="truncate">{patient.lastVisit || "—"}</span>
      </div>

      <p className="hidden lg:block text-sm text-muted-foreground text-center tabular-nums">
        {patient.info?.age ?? "—"}
      </p>

      <div className="hidden lg:block">
        <PatientStatusBadge patient={patient} className="px-2 whitespace-nowrap" />
      </div>

      <PatientActions
        patient={patient}
        onSelectPatient={onSelectPatient}
        onViewProfile={onViewProfile}
        canEdit={canEdit}
        onDelete={onDelete}
        variant="desktop"
      />
    </div>
  );
}
