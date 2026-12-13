import { Button } from "@/components/ui/primitives/button";
import { Edit, Trash2 } from "lucide-react";
import { PatientActionsProps } from "./types";

/**
 * Row actions, copied from the patient management system minus the
 * "view chart" (eye) button: in Daama the whole row already opens
 * the chart, so an eye button would duplicate the row click.
 * Edit opens the patient form; Delete asks via the copied
 * DeleteConfirmationDialog (handled by the parent).
 */
export function PatientActions({
  patient,
  onSelectPatient,
  canEdit,
  onDelete,
  variant,
}: PatientActionsProps) {
  if (variant === "desktop") {
    return (
      <div
        className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {canEdit && (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
            onClick={() => onSelectPatient(patient)}
            aria-label="Edit patient"
            title="Edit"
          >
            <Edit className="h-4 w-4" />
          </Button>
        )}
        {canEdit && onDelete && (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
            onClick={() => onDelete(patient)}
            aria-label="Delete patient"
            title="Delete"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>
    );
  }

  // Mobile variant
  return (
    <div
      className="flex items-center gap-2"
      onClick={(e) => e.stopPropagation()}
    >
      {canEdit && (
        <Button
          variant="outline"
          size="sm"
          className="flex-1 h-9 text-xs font-medium hover:border-primary/50 hover:bg-primary/5 transition-colors"
          onClick={() => onSelectPatient(patient)}
        >
          <Edit className="h-3.5 w-3.5 mr-1.5" />
          Edit
        </Button>
      )}
      {canEdit && onDelete && (
        <Button
          variant="outline"
          size="sm"
          className="h-9 text-xs font-medium text-destructive hover:text-destructive hover:bg-destructive/10 hover:border-destructive/30 transition-colors"
          onClick={() => onDelete(patient)}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      )}
    </div>
  );
}
