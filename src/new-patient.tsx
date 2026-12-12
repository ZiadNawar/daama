import { useEffect, useRef, useState, type FormEvent } from "react";
import { registerPatient } from "./directory-api";
import type { Patient } from "./types/patient";

export function NewPatient({ onClose, onSaved }: { onClose: () => void; onSaved: (patient: Patient) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [id] = useState(() => crypto.randomUUID());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { dialog.current?.showModal(); }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? "").trim();
    setSaving(true);
    setError("");
    try {
      const patient = await registerPatient(id, {
        name: value("name"),
        email: value("email") || null,
        phone: value("phone") || null,
        age: value("age") ? Number(value("age")) : null,
      });
      onSaved(patient);
    } catch (reason) {
      setError(reason instanceof TypeError ? "Connection interrupted. Retry to confirm this registration."
        : reason instanceof Error ? reason.message : "Could not register the patient.");
      setSaving(false);
    }
  }

  return (
    <dialog ref={dialog} onClose={onClose} onCancel={event => { if (saving) event.preventDefault(); }}
      aria-labelledby="registration-title">
      <h2 id="registration-title">Add patient</h2>
      <form className="registration" onSubmit={submit} autoComplete="off">
        <label>Full name<input name="name" required maxLength={160} autoFocus /></label>
        <label>Email (optional)<input type="email" name="email" maxLength={254} /></label>
        <label>Phone (optional)<input type="tel" name="phone" maxLength={48} /></label>
        <label>Age (optional)<input type="number" name="age" min="0" max="130" step="1" /></label>
        {error && <p role="alert">{error}</p>}
        <div className="form-actions">
          <button type="button" className="plain-button" disabled={saving} onClick={() => dialog.current?.close()}>Cancel</button>
          <button className="primary-button" disabled={saving}>{saving ? "Saving…" : "Save patient"}</button>
        </div>
      </form>
    </dialog>
  );
}
