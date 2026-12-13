"use client";

import { PatientListProps } from "./types";
import { PatientListHeader } from "./patient-list-header";
import { PatientDesktopRow } from "./patient-desktop-row";
import { PatientMobileCard } from "./patient-mobile-card";
import { PatientEmptyState } from "./patient-empty-state";

/**
 * PatientList — Responsive list/table view
 * Refactored into subcomponents handling SRP.
 */
export function PatientList({
  patients,
  totalCount,
  onSelectPatient,
  onViewProfile,
  canEdit = true,
  onDelete,
}: PatientListProps) {
  return (
    <div className="space-y-3">
      <PatientListHeader count={totalCount ?? patients.length} />

      <div className="flex flex-col">
        {patients.map((patient, idx) => (
          <div
            key={patient.id}
            className="animate-fade-in-up"
            style={{
              animationDelay: `${idx * 0.03}s`,
              animationFillMode: "forwards",
            }}
          >
            <PatientDesktopRow
              patient={patient}
              onSelectPatient={onSelectPatient}
              onViewProfile={onViewProfile}
              canEdit={canEdit}
              onDelete={onDelete}
            />
            <PatientMobileCard
              patient={patient}
              onSelectPatient={onSelectPatient}
              onViewProfile={onViewProfile}
              canEdit={canEdit}
              onDelete={onDelete}
            />
          </div>
        ))}
      </div>

      {patients.length === 0 && <PatientEmptyState />}
    </div>
  );
}

export * from "./types";
