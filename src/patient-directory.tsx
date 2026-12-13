import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { PatientList } from "./components/patient/patient-list";
import { PatientProfile } from "./components/patient/chart/patient-profile";
import { CalendarPage } from "./components/calendar/calendar-page";
import { AppNavbar } from "./components/layout/AppNavbar";
import { Sidebar } from "./components/sidebar/Sidebar";
import { Button } from "./components/ui/primitives/button";
import { searchPatients } from "./lib/utils/search-patients";
import type { Patient } from "./types/patient";
import type { Appointment } from "./types/appointment";
import { listPatients, deletePatient, getPatient } from "./directory-api";
import { DeleteConfirmationDialog } from "@/components/ui/overlay/delete-confirmation-dialog";
import { listAppointments } from "./calendar-api";
import { PatientForm, type PatientEditSection } from "./new-patient";

type Route =
  | { kind: "directory" }
  | { kind: "calendar" }
  | { kind: "patient"; id: string; edit: PatientEditSection | null };

const EDIT_SECTIONS: PatientEditSection[] = ["personal", "contact", "insurance", "medical", "vitals", "visits"];

function routeFromHash(): Route {
  if (window.location.hash.startsWith("#/calendar")) return { kind: "calendar" };
  const match = /^#\/patients\/([\w-]+)/.exec(window.location.hash);
  if (!match) return { kind: "directory" };
  const query = window.location.hash.slice(window.location.hash.indexOf("?") + 1);
  const requested = new URLSearchParams(query).get("edit");
  const edit = EDIT_SECTIONS.includes(requested as PatientEditSection) ? requested as PatientEditSection : null;
  return { kind: "patient", id: match[1], edit };
}

/**
 * Patient directory in the patient management system's app shell
 * (navbar + sidebar + main). Opening a patient goes to their chart page
 * (#/patients/<uid>), like /dashboard/patient/[id] in the cloud system.
 */
type ThemePreference = "light" | "dark" | "system";

function initialTheme(): ThemePreference {
  const param = new URLSearchParams(window.location.search).get("theme");
  const stored = window.localStorage.getItem("daama-theme");
  // PMS defaultTheme="dark": first visit is dark unless a valid preference says otherwise.
  return [param, stored].find((value): value is ThemePreference =>
    value === "light" || value === "dark" || value === "system") ?? "dark";
}

function PatientDirectory() {
  const [theme, setTheme] = useState<ThemePreference>(() => initialTheme());
  const [patients, setPatients] = useState<Patient[] | null>(null);
  const [fullPatient, setFullPatient] = useState<Patient | null>(null);
  const [patientNotFound, setPatientNotFound] = useState(false);
  const [patientAppointments, setPatientAppointments] = useState<Appointment[]>([]);
  const [visibleCount, setVisibleCount] = useState(60);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [adding, setAdding] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Patient | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [query, setQuery] = useState("");
  const [route, setRoute] = useState<Route>(() => routeFromHash());
  const [collapsed, setCollapsed] = useState(false);
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  const matches = searchPatients(patients ?? [], query);
  const selected = route.kind === "patient" && fullPatient?.id === route.id ? fullPatient : null;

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

  useEffect(() => { setVisibleCount(60); }, [query, attempt]);

  const patientRouteId = route.kind === "patient" ? route.id : null;
  useEffect(() => {
    if (!patientRouteId) return;
    const controller = new AbortController();
    setPatientNotFound(false);
    getPatient(patientRouteId, controller.signal).then(record => {
      if (!controller.signal.aborted) setFullPatient(record);
    }).catch(() => {
      if (!controller.signal.aborted) setPatientNotFound(true);
    });
    listAppointments({ patientId: patientRouteId }, controller.signal)
      .then(records => { if (!controller.signal.aborted) setPatientAppointments(records); })
      .catch(() => { if (!controller.signal.aborted) setPatientAppointments([]); });
    return () => controller.abort();
  }, [patientRouteId]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      document.documentElement.classList.toggle(
        "dark", theme === "dark" || (theme === "system" && media.matches));
      window.localStorage.setItem("daama-theme", theme);
      const params = new URLSearchParams(window.location.search);
      if (params.has("theme")) {
        params.delete("theme");
        const query = params.toString();
        window.history.replaceState(null, "", window.location.pathname + (query ? `?${query}` : "") + window.location.hash);
      }
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme]);

  const toggleTheme = () => setTheme(current =>
    current === "system" ? "light" : current === "light" ? "dark" : "system");

  useEffect(() => {
    const onHashChange = () => {
      setRoute(routeFromHash());
      setAdding(false);
      setPendingDelete(null);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const openPatient = (patient: Patient) => { window.location.hash = `/patients/${patient.id}`; };
  const closePatient = () => {
    window.history.pushState(null, "", window.location.pathname);
    setRoute({ kind: "directory" });
  };
  const confirmDelete = async () => {
    if (!pendingDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      await deletePatient(pendingDelete.id);
      const deletedId = pendingDelete.id;
      setPatients(current => (current ?? []).filter(row => row.id !== deletedId));
      if (fullPatient?.id === deletedId) setFullPatient(null);
      if (route.kind === "patient" && route.id === deletedId) closePatient();
      setPendingDelete(null);
    } catch (reason) {
      setPendingDelete(null);
      setError(reason instanceof Error ? reason.message : "Could not delete the patient.");
      setAttempt(n => n + 1);
    } finally {
      setIsDeleting(false);
    }
  };
  const savePatient = (saved: Patient) => {
    setPatients(current => [...(current ?? []).filter(row => row.id !== saved.id), saved]
      .sort((a, b) => a.info.name.localeCompare(b.info.name)));
    setFullPatient(saved);
    setAdding(false);
    openPatient(saved);
  };
  const updatePatientRecord = (updated: Patient) => {
    setPatients(current => [...(current ?? []).filter(row => row.id !== updated.id), updated]
      .sort((a, b) => a.info.name.localeCompare(b.info.name)));
    setFullPatient(updated);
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
        theme={theme}
        onToggleTheme={toggleTheme}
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
            activeView={route.kind === "calendar" ? "calendar" : "patients"}
            onView={(view) => {
              if (view === "calendar") window.location.hash = "/calendar";
              else closePatient();
              setShowMobileSidebar(false);
            }}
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
              <PatientProfile
                patient={selected}
                appointments={patientAppointments}
                editSection={route.kind === "patient" ? route.edit : null}
                onClose={closePatient}
                onPatientUpdated={updatePatientRecord}
              />
            </div>
          ) : route.kind === "calendar" ? (
            <div className="animate-fade-in h-full w-full">
              <CalendarPage patients={patients ?? []} />
            </div>
          ) : route.kind === "patient" ? (
            patientNotFound ? (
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
              <div className="p-6"><p role="status">Loading patient…</p></div>
            )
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
                  <PatientList
                    patients={matches.slice(0, visibleCount)}
                    totalCount={matches.length}
                    onSelectPatient={(patient) => { window.location.hash = `/patients/${patient.id}?edit=personal`; }}
                    onViewProfile={openPatient}
                    onDelete={(patient) => setPendingDelete(patient)}
                  />
                  {visibleCount < matches.length && (
                    <Button variant="outline" size="sm" className="w-full mt-3" onClick={() => setVisibleCount(count => count + 60)}>
                      Show more patients ({matches.length - visibleCount} remaining)
                    </Button>
                  )}
                  <span className="sr-only" role="status">{matches.length} matching patients</span>
                </>}
              </section>
            </div>
          )}
        </main>
      </div>

      {adding && <PatientForm
        onClose={() => setAdding(false)} onSaved={savePatient} />}
      <DeleteConfirmationDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => { if (!open) setPendingDelete(null); }}
        onConfirm={confirmDelete}
        isDeleting={isDeleting}
        title={pendingDelete ? `Delete ${pendingDelete.info.name}?` : "Are you sure?"}
        description="This will permanently delete the patient and their appointments. This action cannot be undone."
      />
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<PatientDirectory />);
