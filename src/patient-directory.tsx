import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { PatientList } from "./components/patient/patient-list";
import { getEffectiveStatus, getStatusLabel } from "./lib/utils/patient-status";
import { searchPatients } from "./lib/utils/search-patients";
import type { Patient } from "./types/patient";
import { listPatients } from "./directory-api";
import { NewPatient } from "./new-patient";

function PatientDirectory() {
  const [patients, setPatients] = useState<Patient[] | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState("");
  const [patient, setPatient] = useState<Patient | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const matches = searchPatients(patients ?? [], query);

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
    if (patient && !dialog.current?.open) dialog.current?.showModal();
  }, [patient]);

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
        <PatientList patients={matches} canEdit={false} onSelectPatient={setPatient} onViewProfile={setPatient} />
        <span className="sr-only" role="status">{matches.length} matching patients</span>
        </>}
      </section>
      {adding && <NewPatient onClose={() => setAdding(false)} onSaved={saved => {
        setPatients(current => [...(current ?? []).filter(row => row.id !== saved.id), saved]
          .sort((a, b) => a.info.name.localeCompare(b.info.name)));
        setQuery("");
        setAdding(false);
      }} />}
      <dialog ref={dialog} onClose={() => setPatient(null)} aria-labelledby="record-name">
        {patient && <>
          <div className="record-head">
            <h2 id="record-name">{patient.info.name}</h2>
            <button type="button" className="plain-button" autoFocus onClick={() => dialog.current?.close()}>Close</button>
          </div>
          <dl>
            <dt>Patient ID</dt><dd>{patient.externalId}</dd>
            <dt>Age</dt><dd>{patient.info.age ?? "—"}</dd>
            <dt>Last visit</dt><dd>{patient.lastVisit || "No visits yet"}</dd>
            <dt>Status</dt><dd>{getStatusLabel(getEffectiveStatus(patient))}</dd>
            <dt>Email</dt><dd>{patient.contactDetails.email || "—"}</dd>
          </dl>
        </>}
      </dialog>
    </>
  );
}

createRoot(document.getElementById("root")!).render(<PatientDirectory />);
