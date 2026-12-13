import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/feedback/avatar";
import { Patient } from "@/types/patient";
import { getSecureImageUrl } from "@/lib/utils/secure-image";

interface PatientAvatarProps {
  patient: Patient;
  size: "sm" | "md";
}

/** Extracts up to 2 characters from the patient name for avatar fallback */
function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2);
}

export function PatientAvatar({ patient, size }: PatientAvatarProps) {
  const className = size === "sm"
    ? "h-10 w-10 border-2 border-background shadow-sm shrink-0 ring-2 ring-transparent group-hover:ring-primary/20 transition-all"
    : "h-11 w-11 border-2 border-background shadow-sm shrink-0";

  return (
    <Avatar className={className}>
      {/* Daama stores no avatar images, so rows show the initials fallback
          instead of the cloud system's placeholder graphic. */}
      {patient.info?.avatar && (
        <AvatarImage
          src={getSecureImageUrl(patient.info.avatar)}
          className="object-cover"
        />
      )}
      <AvatarFallback className="text-xs font-semibold bg-primary/10 text-primary">
        {getInitials(patient.info?.name || "?")}
      </AvatarFallback>
    </Avatar>
  );
}
