import { Badge } from "@/components/ui/feedback/badge";
import { Users } from "lucide-react";

interface PatientListHeaderProps {
  count: number;
}

export function PatientListHeader({ count }: PatientListHeaderProps) {
  return (
    <>
      {/* ── Header row (count + column labels) ────────────── */}
      <div className="flex items-center justify-between px-1 mb-1">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-primary/70" />
          <h2 className="text-lg font-semibold text-foreground">Patients</h2>
          <Badge variant="secondary" className="text-xs font-medium tabular-nums">
            {count}
          </Badge>
        </div>
      </div>

      {/* ── Column header (desktop only) ──────────────────── */}
      <div className="hidden lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.6fr)_minmax(0,1fr)_auto] gap-4 items-center px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground dark:text-muted-foreground/80 border-b border-border/60 bg-muted/30 rounded-t-xl">
        <span>Patient</span>
        <span>Condition</span>
        <span>Phone</span>
        <span>Last Visit</span>
        <span className="text-center">Age</span>
        <span>Status</span>
        <span className="text-right">Actions</span>
      </div>
    </>
  );
}
