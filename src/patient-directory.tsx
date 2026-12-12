import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { PatientList } from "./components/patient/patient-list";
import { PatientProfile } from "./components/patient/chart/patient-profile";
import { AppNavbar } from "./components/layout/AppNavbar";
import { Sidebar } from "./components/sidebar/Sidebar";
import { Button } from "./components/ui/primitives/button";
import { searchPatients } from "./lib/utils/search-patients";
import type { Patient } from "./types/patient";
import { listPatients } from "./directory-api";
import { PatientForm } from "./new-patient";

function patientIdFromHash(): string | null {
  return /^#\/patients\/([\w-]+)/.exec(window.location.hash)?.[1] ?? null;
}

/**
 * Patient directory in the patient management system's app shell
 * (navbar + sidebar + main). Opening a patient goes to their chart page
 * (#/patients/<uid>), like /dashboard/patient/[id] in the cloud system.
 */
function PatientDirectory() {
  const [patients, setPatients] = useState<Patient[] | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Patient | null>(null);
  const [query, setQuery] = useState("");
  const [routeId, setRouteId] = useState<string | null>(() => patientIdFromHash());
  const [collapsed, setCollapsed] = useState(false);
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  const matches = searchPatients(patients ?? [], query);
  const selected = routeId ? patients?.find(row => row.id === routeId) ?? null : null;

  useEffect(() => {
    const controller = new AbortController();
    setError("");
    listPatients(controller.signal).then(records => {
      if (!controller.signal.aborted) setPatients(records);
    }).catch(reason => {
      if (!controller.signal.aborted) setError(reason instanceof TypeError ? "Could not reach the patient service."
        : reason instanceof Error ? reason.message : "Could not load patients.");
    });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    const onHashChange = () => setRouteId(patientIdFromHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const openPatient = (patient: Patient) => { window.location.hash = `/patients/${patient.id}`; };
  const closePatient = () => {
    window.history.pushState(null, "", window.location.pathname);
    setRouteId(null);
  };
  const savePatient = (saved: Patient) => {
    setPatients(current => [...(current ?? []).filter(row => row.id !== saved.id), saved]
      .sort((a, b) => a.info.name.localeCompare(b.info.name)));
    setAdding(false);
    const wasEditing = editing !== null;
    setEditing(null);
    if (!wasEditing) openPatient(saved);
  };

  return (
    <div className="h-screen bg-background flex flex-col overflow-hidden">
      <AppNavbar
        searchTerm={query}
        onSearchChange={setQuery}
        searchResults={query ? matches.slice(0, 6) : []}
        onSelectSearchResult={(patient) => { openPatient(patient); setQuery(""); }}
        onAddPatient={() => setAdding(true)}
        onToggleMobileSidebar={() => setShowMobileSidebar(prev => !prev)}
      />

      {/* Body: [nav sidebar] [main content] */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left navigation sidebar */}
        <div
          className={`fixed md:relative h-full z-50 md:z-40 transition-all duration-300 ease-in-out overflow-hidden
            ${showMobileSidebar ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
            ${collapsed ? "w-16 md:w-20" : "w-64 md:w-64"}
          `}
        >
          <Sidebar
            collapsed={collapsed}
            setCollapsed={setCollapsed}
            onPatients={() => { closePatient(); setShowMobileSidebar(false); }}
          />
        </div>

        {/* Mobile sidebar backdrop */}
        {showMobileSidebar && (
          <div
            className="fixed inset-0 bg-black/50 z-40 md:hidden"
            onClick={() => setShowMobileSidebar(false)}
          />
        )}

        {/* Main content area */}
        <main className="flex-1 w-full overflow-x-hidden transition-all duration-300 overflow-y-auto p-0">
          {selected ? (
            <div className="animate-fade-in h-full w-full">
              <PatientProfile patient={selected} onClose={closePatient} onEdit={() => setEditing(selected)} />
            </div>
          ) : routeId && patients ? (
            <div className="flex items-center justify-center h-full w-full">
              <div className="text-center space-y-4">
                <p className="text-lg font-medium text-destructive">Failed to load patient details.</p>
                <button
                  type="button"
                  onClick={closePatient}
                  className="text-sm text-primary underline hover:no-underline"
                >
                  Go back to Patients
                </button>
              </div>
            </div>
          ) : (
            <div className="mx-auto w-full max-w-[1190px] px-4 py-6 md:px-6">
              <div className="page-head">
                <h1 className="text-h1">Patient directory</h1>
                {patients && <Button size="sm" onClick={() => setAdding(true)}>Add patient</Button>}
              </div>
              <section className="directory" aria-label="Patient directory">
                {error && (
                  <div role="alert" className="flex items-center gap-3">
                    <span>{error}</span>
                    <Button variant="outline" size="sm" onClick={() => setAttempt(n => n + 1)}>Retry</Button>
                  </div>
                )}
                {!error && !patients && <p role="status">Loading patients…</p>}
                {patients && <>
                  <PatientList patients={matches} canEdit={false} onSelectPatient={openPatient} onViewProfile={openPatient} />
                  <span className="sr-only" role="status">{matches.length} matching patients</span>
                </>}
              </section>
            </div>
          )}
        </main>
      </div>

      {(adding || editing) && <PatientForm patient={editing ?? undefined}
        onClose={() => { setAdding(false); setEditing(null); }} onSaved={savePatient} />}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<PatientDirectory />);
