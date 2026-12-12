import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { PatientList } from "./components/patient/patient-list";
import { getEffectiveStatus, getStatusLabel } from "./lib/utils/patient-status";
import { searchPatients } from "./lib/utils/search-patients";
import type { Patient } from "./types/patient";
import { listPatients } from "./directory-api";
import { PatientForm } from "./new-patient";

function PatientDirectory() {
  const [patients, setPatients] = useState<Patient[] | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Patient | null>(null);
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
      {(adding || editing) && <PatientForm patient={editing ?? undefined}
        onClose={() => { setAdding(false); setEditing(null); }} onSaved={saved => {
          setPatients(current => [...(current ?? []).filter(row => row.id !== saved.id), saved]
            .sort((a, b) => a.info.name.localeCompare(b.info.name)));
          setQuery("");
          setAdding(false);
          setEditing(null);
          setPatient(saved);
        }} />}
      <dialog ref={dialog} onClose={() => setPatient(null)} aria-labelledby="record-name">
        {patient && <>
          <div className="record-head">
            <h2 id="record-name">{patient.info.name}</h2>
            <span className="record-actions">
              <button type="button" className="primary-button" onClick={() => setEditing(patient)}>Edit patient</button>
              <button type="button" className="plain-button" autoFocus onClick={() => dialog.current?.close()}>Close</button>
            </span>
          </div>
          <dl>
            <dt>Patient ID</dt><dd>{patient.id}</dd>
            {patient.externalId && patient.externalId !== patient.id && <>
              <dt>External ID</dt><dd>{patient.externalId}</dd>
            </>}
            <dt>Date of birth</dt><dd>{patient.info.dateOfBirth || "—"}</dd>
            <dt>Age</dt><dd>{patient.info.age ?? "—"}</dd>
            <dt>Gender</dt><dd>{patient.info.gender ? patient.info.gender[0].toUpperCase() + patient.info.gender.slice(1) : "—"}</dd>
            <dt>Last visit</dt><dd>{patient.lastVisit || "No visits yet"}</dd>
            <dt>Status</dt><dd>{getStatusLabel(getEffectiveStatus(patient))}</dd>
            <dt>Email</dt><dd>{patient.contactDetails.email || "—"}</dd>
            <dt>Phone</dt><dd>{patient.contactDetails.phone || "—"}</dd>
            <dt>Address</dt><dd>{patient.contactDetails.address || "—"}</dd>
            {patient.emergencyContact && <>
              <dt>Emergency contact</dt>
              <dd>{[patient.emergencyContact.name, patient.emergencyContact.phone,
                patient.emergencyContact.relationship].filter(Boolean).join(" · ") || "—"}</dd>
            </>}
            {patient.insurance && <>
              <dt>Insurance</dt>
              <dd>{[patient.insurance.provider,
                patient.insurance.policyNumber && `#${patient.insurance.policyNumber}`]
                .filter(Boolean).join(" · ") || "—"}</dd>
            </>}
          </dl>
          <div className="record-sections">
            {(patient.medicalHistory?.allergies?.length || patient.medicalHistory?.medications?.length
              || patient.medicalHistory?.conditions?.length || patient.medicalHistory?.surgeries?.length) && (
              <section>
                <h3>Medical history</h3>
                <dl>
                  {!!patient.medicalHistory?.allergies?.length && <><dt>Allergies</dt><dd>{patient.medicalHistory.allergies.join(", ")}</dd></>}
                  {!!patient.medicalHistory?.medications?.length && <><dt>Medications</dt><dd>{patient.medicalHistory.medications.join(", ")}</dd></>}
                  {!!patient.medicalHistory?.conditions?.length && <><dt>Conditions</dt><dd>{patient.medicalHistory.conditions.join(", ")}</dd></>}
                  {!!patient.medicalHistory?.surgeries?.length && <><dt>Surgeries</dt><dd>{patient.medicalHistory.surgeries.join(", ")}</dd></>}
                </dl>
              </section>
            )}
            {patient.vitals && (patient.vitals.height || patient.vitals.weight || patient.vitals.bloodPressure
              || patient.vitals.heartRate || patient.vitals.temperature) && (
              <section>
                <h3>Vitals{patient.vitals.lastUpdated ? ` (updated ${patient.vitals.lastUpdated})` : ""}</h3>
                <dl>
                  {patient.vitals.height && <><dt>Height</dt><dd>{patient.vitals.height}</dd></>}
                  {patient.vitals.weight && <><dt>Weight</dt><dd>{patient.vitals.weight}</dd></>}
                  {patient.vitals.bloodPressure && <><dt>Blood pressure</dt><dd>{patient.vitals.bloodPressure}</dd></>}
                  {patient.vitals.heartRate && <><dt>Heart rate</dt><dd>{patient.vitals.heartRate}</dd></>}
                  {patient.vitals.temperature && <><dt>Temperature</dt><dd>{patient.vitals.temperature}</dd></>}
                </dl>
              </section>
            )}
            {!!patient.medicalVisitHistory?.length && (
              <section>
                <h3>Visit history</h3>
                {patient.medicalVisitHistory.map(visit => (
                  <p key={visit.id || `${visit.date}-${visit.doctor}`}>
                    <strong>{visit.date || "—"}</strong> · {visit.doctor || "—"} · {visit.diagnosis || "—"}
                    {visit.clinicalNotes && <><br />{visit.clinicalNotes}</>}
                    {visit.nextAppointment && <><br />Next appointment: {visit.nextAppointment}</>}
                  </p>
                ))}
              </section>
            )}
            {!!patient.documents?.length && (
              <section>
                <h3>Documents</h3>
                {patient.documents.map(document => (
                  <p key={document.id || document.name}>{document.name} ({document.type || "file"}, {document.date || "—"})</p>
                ))}
              </section>
            )}
            {!!patient.media?.length && (
              <section>
                <h3>Media</h3>
                {patient.media.map((item, index) => (
                  <p key={item.id ?? index}>{item.date || "—"} · {item.doctorComment || "—"} ({item.images?.length ?? 0} images)</p>
                ))}
              </section>
            )}
            {!!patient.callHistory?.length && (
              <section>
                <h3>Call history</h3>
                {patient.callHistory.map(call => (
                  <p key={call.id || `${call.date}-${call.type}`}>
                    {call.date || "—"} · {call.type} · {call.duration}s
                    {call.notes && <> · {call.notes}</>}
                  </p>
                ))}
              </section>
            )}
          </div>
        </>}
      </dialog>
    </>
  );
}

createRoot(document.getElementById("root")!).render(<PatientDirectory />);
