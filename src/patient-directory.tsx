import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { PatientList } from "./components/patient/patient-list";
import { PatientProfile } from "./components/patient/chart/patient-profile";
import { searchPatients } from "./lib/utils/search-patients";
import type { Patient } from "./types/patient";
import { listPatients } from "./directory-api";
import { PatientForm } from "./new-patient";

function patientIdFromHash(): string | null {
  return /^#\/patients\/([\w-]+)/.exec(window.location.hash)?.[1] ?? null;
}

/**
 * Patient directory. Opening a patient goes to their chart page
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
  const search = useRef<HTMLInputElement>(null);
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

  if (routeId && patients && !selected) {
    return (
      <div className="flex items-center justify-center patient-not-found">
        <div className="text-center space-y-4">
          <p className="text-lg font-medium">Failed to load patient details.</p>
          <button type="button" onClick={closePatient} className="text-sm text-primary underline hover:no-underline">
            Go back to Patients
          </button>
        </div>
      </div>
    );
  }

  if (selected) {
    return (
      <>
        <div className="animate-fade-in patient-page">
          <PatientProfile patient={selected} onClose={closePatient} onEdit={() => setEditing(selected)} />
        </div>
        {(adding || editing) && <PatientForm patient={editing ?? undefined}
          onClose={() => { setAdding(false); setEditing(null); }} onSaved={saved => {
            setPatients(current => [...(current ?? []).filter(row => row.id !== saved.id), saved]
              .sort((a, b) => a.info.name.localeCompare(b.info.name)));
            setQuery("");
            setAdding(false);
            setEditing(null);
            if (!editing) openPatient(saved);
          }} />}
      </>
    );
  }

  return (
    <>
      <div className="page-head"><h1>Patient directory</h1>
        {patients && <button className="primary-button" onClick={() => setAdding(true)}>Add patient</button>}
      </div>
      <section className="directory" aria-label="Patient directory">
        {error && <div role="alert">{error} <button className="plain-button" onClick={() => setAttempt(n => n + 1)}>Retry</button></div>}
        {!error && !patients && <p role="status">Loading patients…</p>}
        {patients && <>
        <div className="search-bar">
          <label htmlFor="search">Search patients</label>
          <div className="search-controls">
            <input id="search" ref={search} type="search" autoComplete="off" spellCheck={false}
              placeholder="Name, patient ID or email" value={query} onChange={event => setQuery(event.target.value)} />
            {query && <button className="plain-button" type="button" onClick={() => {
              setQuery("");
              search.current?.focus();
            }}>Clear</button>}
          </div>
        </div>
        <PatientList patients={matches} canEdit={false} onSelectPatient={openPatient} onViewProfile={openPatient} />
        <span className="sr-only" role="status">{matches.length} matching patients</span>
        </>}
      </section>
      {(adding || editing) && <PatientForm patient={editing ?? undefined}
        onClose={() => { setAdding(false); setEditing(null); }} onSaved={saved => {
          setPatients(current => [...(current ?? []).filter(row => row.id !== saved.id), saved]
            .sort((a, b) => a.info.name.localeCompare(b.info.name)));
          setQuery("");
          setAdding(false);
          setEditing(null);
          openPatient(saved);
        }} />}
    </>
  );
}

createRoot(document.getElementById("root")!).render(<PatientDirectory />);
