import { useState, type FormEvent } from "react";
import { Patient, type DocumentRecord } from "@/types/patient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/layout/card";
import { Button } from "@/components/ui/primitives/button";
import { Input } from "@/components/ui/inputs/input";
import { Textarea } from "@/components/ui/inputs/textarea";
import { DeleteConfirmationDialog } from "@/components/ui/overlay/delete-confirmation-dialog";
import { FileText, Pencil, Plus, Trash2, Download } from "lucide-react";
import { deleteStoredDocument, updatePatient, uploadDocumentFile } from "@/directory-api";
import { registrationFromPatient } from "@/new-patient";

interface Draft {
    docId: string | null;
    name: string;
    comments: string;
    url: string;
    file: File | null;
}

function toStoredDocument(document: DocumentRecord) {
    return {
        id: document.id, name: document.name, url: document.url, type: document.type,
        size: document.size, date: document.date, uploaded_by: document.uploadedBy,
        uploaded_by_name: document.uploadedByName, comments: document.comments,
        created_at: document.createdAt, updated_at: document.updatedAt,
    };
}

/** Copied from the patient management system: images and PDFs open inline, others download. */
function isViewable(record: DocumentRecord): boolean {
    const mimeViewable = record.type?.startsWith("image/") || record.type === "application/pdf";
    const ext = record.name.split(".").pop()?.toLowerCase();
    const extViewable = ["jpg", "jpeg", "png", "gif", "webp", "svg", "pdf"].includes(ext || "");
    return mimeViewable || extViewable;
}

/**
 * Documents with in-place add/edit (the PMS Documents tab flows:
 * upload file or link, download/view, delete with confirmation).
 * Files are stored by the local API; metadata lives in the chart.
 */
export function PatientDocuments({ patient, onPatientUpdated }: {
    patient: Patient;
    onPatientUpdated: (patient: Patient) => void;
}) {
    const documents = patient.documents ?? [];
    const [draft, setDraft] = useState<Draft | null>(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [deleteRecord, setDeleteRecord] = useState<DocumentRecord | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const saveDocuments = async (next: ReturnType<typeof toStoredDocument>[]) => {
        const registration = registrationFromPatient(patient);
        registration.chart.documents = next;
        onPatientUpdated(await updatePatient(patient.id, registration));
    };

    async function saveDraft(event: FormEvent) {
        event.preventDefault();
        if (!draft || saving) return;
        setSaving(true);
        setError("");
        try {
            const existing = draft.docId ? documents.find(doc => doc.id === draft.docId) : undefined;
            let finalUrl = draft.url.trim();
            let type = existing?.type || "mobile/upload";
            let size = existing?.size || 0;
            let name = draft.name.trim();
            if (draft.file) {
                if (draft.file.size > 10 * 1024 * 1024) throw new Error("That document is larger than 10 MB.");
                if (draft.file.size === 0) throw new Error("That document is empty.");
                const uploaded = await uploadDocumentFile(patient.id, draft.file);
                finalUrl = uploaded.url;
                type = uploaded.type;
                size = uploaded.size;
                if (!name) name = uploaded.name;
                if (existing) await deleteStoredDocument(existing.url).catch(() => undefined);
            }
            if (!finalUrl) throw new Error("Choose a file or paste a link.");
            if (!name) throw new Error("Give the document a name.");
            const now = new Date().toISOString();
            const record = {
                id: draft.docId || crypto.randomUUID(),
                name,
                url: finalUrl,
                type,
                size,
                date: existing?.date || now,
                uploaded_by: existing?.uploadedBy || "Staff",
                uploaded_by_name: existing?.uploadedByName || "",
                comments: draft.comments.trim(),
                created_at: existing?.createdAt || now,
                updated_at: now,
            };
            const stored = documents.map(toStoredDocument);
            const next = existing
                ? stored.map(doc => doc.id === record.id ? record : doc)
                : [record, ...stored];
            await saveDocuments(next);
            setDraft(null);
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Failed to save the document.");
        } finally {
            setSaving(false);
        }
    }

    async function removeDocument() {
        if (!deleteRecord || isDeleting) return;
        setIsDeleting(true);
        try {
            await deleteStoredDocument(deleteRecord.url).catch(() => undefined);
            await saveDocuments(documents.filter(doc => doc.id !== deleteRecord.id).map(toStoredDocument));
            setDeleteRecord(null);
            if (draft?.docId === deleteRecord.id) setDraft(null);
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Failed to delete the document.");
        } finally {
            setIsDeleting(false);
        }
    }

    const openDocument = (record: DocumentRecord) => {
        if (!record.url) return;
        const isLocal = record.url.startsWith("/api/documents/");
        const url = isLocal && isViewable(record) ? `${record.url}?inline=true` : record.url;
        window.open(url, "_blank", "noopener");
    };

    return (
        <div className="space-y-4 md:space-y-6">
            <div className="flex justify-end">
                <Button size="sm" onClick={() => { setDraft({ docId: null, name: "", comments: "", url: "", file: null }); setError(""); }}>
                    <Plus className="h-4 w-4 mr-1.5" />
                    Add document
                </Button>
            </div>

            {draft && (
                <Card className="transition-all duration-300 border-muted/50 shadow-sm">
                    <CardHeader>
                        <CardTitle>{draft.docId ? "Edit document" : "New document"}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form className="registration" onSubmit={saveDraft} autoComplete="off">
                            <label>File (optional)<Input type="file" onChange={e => setDraft(current => current ? { ...current, file: e.target.files?.[0] ?? null } : current)} /></label>
                            <label>Name<Input name="doc_name" required={!draft.file} maxLength={300} placeholder="e.g. Lab results.pdf"
                                value={draft.name} onChange={e => setDraft(current => current ? { ...current, name: e.target.value } : current)} /></label>
                            <label>Or paste a link (optional)<Input name="doc_url" type="url" maxLength={2000} placeholder="https://…"
                                value={draft.url} onChange={e => setDraft(current => current ? { ...current, url: e.target.value } : current)} /></label>
                            <label>Comments<Textarea name="doc_comments" rows={2} maxLength={2000}
                                value={draft.comments} onChange={e => setDraft(current => current ? { ...current, comments: e.target.value } : current)} /></label>
                            {error && <p role="alert">{error}</p>}
                            <div className="form-actions">
                                <Button type="button" variant="outline" size="sm" disabled={saving} onClick={() => setDraft(null)}>Cancel</Button>
                                <Button type="submit" size="sm" disabled={saving}>{saving ? "Saving…" : "Save document"}</Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            )}

            {!documents.length && !draft && (
                <p className="text-muted-foreground italic">No documents recorded yet.</p>
            )}
            {!!documents.length && (
                <Card className="transition-all duration-300 border-muted/50 shadow-sm">
                    <CardHeader>
                        <CardTitle>Documents</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {documents.map(document => (
                            <div key={document.id || document.name} className="flex items-start gap-3 border-b border-border/40 pb-3 last:border-0 last:pb-0">
                                <FileText className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-semibold truncate">{document.name}</p>
                                    <p className="text-sm text-muted-foreground">
                                        {[document.type, document.date, document.uploadedByName || document.uploadedBy]
                                            .filter(Boolean).join(" · ") || "—"}
                                    </p>
                                    {document.comments && (
                                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">{document.comments}</p>
                                    )}
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                    {document.url && (
                                        <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-foreground"
                                            onClick={() => openDocument(document)} aria-label={`Download ${document.name}`} title="Download">
                                            <Download className="h-4 w-4" />
                                        </Button>
                                    )}
                                    <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-foreground"
                                        onClick={() => {
                                            setDraft({
                                                docId: document.id, name: document.name, comments: document.comments ?? "",
                                                url: document.url && !document.url.startsWith("/api/documents/") ? document.url : "", file: null,
                                            });
                                            setError("");
                                        }}
                                        aria-label={`Edit ${document.name}`} title="Edit">
                                        <Pencil className="h-4 w-4" />
                                    </Button>
                                    <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                        onClick={() => setDeleteRecord(document)} aria-label={`Delete ${document.name}`} title="Delete">
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            )}

            <DeleteConfirmationDialog
                open={!!deleteRecord}
                onOpenChange={(open) => !open && setDeleteRecord(null)}
                onConfirm={removeDocument}
                title="Delete Document"
                description={deleteRecord ? `Are you sure you want to delete "${deleteRecord.name}"? this action cannot be undone.` : ""}
                isDeleting={isDeleting}
            />
        </div>
    );
}
