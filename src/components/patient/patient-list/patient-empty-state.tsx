import { Users } from "lucide-react";

export function PatientEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground border-2 border-dashed rounded-xl bg-muted/10">
      <div className="h-14 w-14 rounded-full bg-muted/20 flex items-center justify-center mb-4">
        <Users className="h-7 w-7 text-muted-foreground/50" />
      </div>
      <p className="font-medium text-base">No patients found</p>
      <p className="text-sm text-muted-foreground/80 mt-1">
        Try adjusting your search terms
      </p>
    </div>
  );
}
