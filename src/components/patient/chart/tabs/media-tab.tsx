import { useState, type FormEvent } from "react";
import { Patient, type MediaRecord } from "@/types/patient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/layout/card";
import { Button } from "@/components/ui/primitives/button";
import { Input } from "@/components/ui/inputs/input";
import { Textarea } from "@/components/ui/inputs/textarea";
import { ImageViewer } from "@/components/ui/data-display/image-viewer";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/overlay/dialog";
import { DeleteConfirmationDialog } from "@/components/ui/overlay/delete-confirmation-dialog";
import { Image as ImageIcon, Pencil, Plus, Trash2, X } from "lucide-react";
import { deleteStoredDocument, updatePatient, uploadDocumentFile } from "@/directory-api";
import { registrationFromPatient } from "@/new-patient";
import { formatLocalDate } from "@/utils/date-format";

interface Draft {
    id: string | null;
    date: string;
    comment: string;
    existingUrls: string[];
    files: File[];
}

function imageUrls(record: MediaRecord): string[] {
    return (record.images ?? []).filter((url): url is string => Boolean(url));
}

function toStoredMedia(record: MediaRecord) {
    return {
        id: record.id ?? null,
        date: record.date,
        doctor_comment: record.doctorComment,
        images: imageUrls(record),
    };
}

/**
 * Media sets (date + doctor comment + images), copied from the PMS
 * Media tab flows: add (upload files), view gallery + lightbox,
 * edit comment/images, delete with confirmation. Editing is inline
 * in this tab rather than the source's dialogs.
 */
export function PatientMedia({ patient, onPatientUpdated }: {
    patient: Patient;
    onPatientUpdated: (patient: Patient) => void;
}) {
    const records = patient.media ?? [];
    const [draft, setDraft] = useState<Draft | null>(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [viewing, setViewing] = useState<MediaRecord | null>(null);
    const [viewerSrc, setViewerSrc] = useState<string | null>(null);
    const [deleteRecord, setDeleteRecord] = useState<MediaRecord | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const saveMedia = async (next: ReturnType<typeof toStoredMedia>[], removedUrls: string[] = []) => {
        const registration = registrationFromPatient(patient);
        registration.chart.media = next;
        const updated = await updatePatient(patient.id, registration);
        onPatientUpdated(updated);
        for (const url of removedUrls) {
            await deleteStoredDocument(url).catch(() => undefined);
        }
    };

    async function saveDraft(event: FormEvent) {
        event.preventDefault();
        if (!draft || saving) return;
        setSaving(true);
        setError("");
        try {
            const uploadedUrls: string[] = [];
            for (const file of draft.files) {
                const uploaded = await uploadDocumentFile(patient.id, file);
                uploadedUrls.push(uploaded.url);
            }
            const urls = [...draft.existingUrls, ...uploadedUrls];
            const original = draft.id ? records.find(record => record.id === draft.id) : undefined;
            const removedUrls = (original ? imageUrls(original) : []).filter(url => !urls.includes(url));
            const record = {
                id: draft.id ?? crypto.randomUUID(),
                date: draft.date,
                doctor_comment: draft.comment.trim(),
                images: urls,
            };
            const stored = records.map(toStoredMedia);
            const next = draft.id
                ? stored.map(item => item.id === record.id ? record : item)
                : [record, ...stored];
            await saveMedia(next, removedUrls);
            setDraft(null);
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Failed to save the media.");
        } finally {
            setSaving(false);
        }
    }

    async function removeRecord() {
        if (!deleteRecord || isDeleting) return;
        setIsDeleting(true);
        try {
            await saveMedia(
                records.filter(record => record !== deleteRecord).map(toStoredMedia),
                imageUrls(deleteRecord),
            );
            setDeleteRecord(null);
            if (draft?.id === deleteRecord.id) setDraft(null);
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Failed to delete the media.");
            setDeleteRecord(null);
        } finally {
            setIsDeleting(false);
        }
    }

    const startAdd = () => {
        setDraft({ id: null, date: formatLocalDate(), comment: "", existingUrls: [], files: [] });
        setError("");
    };

    const startEdit = (record: MediaRecord) => {
        setDraft({
            id: record.id ?? null,
            date: record.date || formatLocalDate(),
            comment: record.doctorComment ?? "",
            existingUrls: imageUrls(record),
            files: [],
        });
        setError("");
    };

    return (
        <div className="space-y-4 md:space-y-6">
            <div className="flex justify-end">
                <Button size="sm" onClick={startAdd}>
                    <Plus className="h-4 w-4 mr-1.5" />
                    Add media
                </Button>
            </div>

            {draft && (
                <Card className="transition-all duration-300 border-muted/50 shadow-sm">
                    <CardHeader>
                        <CardTitle>{draft.id ? "Edit media" : "New media"}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form className="registration" onSubmit={saveDraft} autoComplete="off">
                            <label>Date
                                <Input type="date" name="media_date" required value={draft.date}
                                    onChange={e => setDraft(current => current ? { ...current, date: e.target.value } : current)} />
                            </label>
                            <label>Doctor comment
                                <Textarea name="media_comment" rows={2} maxLength={1000} placeholder="Describe the visit and notes for this media set..."
                                    value={draft.comment}
                                    onChange={e => setDraft(current => current ? { ...current, comment: e.target.value } : current)} />
                            </label>
                            <div className="space-y-2">
                                <p className="text-sm font-medium">Images</p>
                                {!!draft.existingUrls.length && (
                                    <div className="flex flex-wrap gap-2">
                                        {draft.existingUrls.map(url => (
                                            <span key={url} className="relative group/media-thumb">
                                                <img src={url} alt="" className="h-16 w-16 rounded-md border object-cover" />
                                                <button
                                                    type="button"
                                                    className="absolute -top-1.5 -right-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow"
                                                    onClick={() => setDraft(current => current ? { ...current, existingUrls: current.existingUrls.filter(item => item !== url) } : current)}
                                                    aria-label={`Remove image ${url}`}
                                                >
                                                    <X className="h-3 w-3" />
                                                </button>
                                            </span>
                                        ))}
                                    </div>
                                )}
                                {!!draft.files.length && (
                                    <div className="flex flex-wrap gap-1.5">
                                        {draft.files.map((file, index) => (
                                            <span key={`${file.name}-${index}`} className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-xs font-medium">
                                                {file.name}
                                                <button
                                                    type="button"
                                                    className="inline-flex items-center justify-center rounded-full hover:bg-muted-foreground/20"
                                                    onClick={() => setDraft(current => current ? { ...current, files: current.files.filter((_, i) => i !== index) } : current)}
                                                    aria-label={`Remove ${file.name}`}
                                                >
                                                    <X className="h-3 w-3" />
                                                </button>
                                            </span>
                                        ))}
                                    </div>
                                )}
                                <Input
                                    type="file" accept="image/*" multiple
                                    onChange={e => {
                                        const files = Array.from(e.target.files ?? []);
                                        if (files.length) {
                                            setDraft(current => current ? { ...current, files: [...current.files, ...files] } : current);
                                        }
                                        e.target.value = "";
                                    }}
                                />
                            </div>
                            {error && <p role="alert">{error}</p>}
                            <div className="form-actions">
                                <Button type="button" variant="outline" size="sm" disabled={saving} onClick={() => setDraft(null)}>Cancel</Button>
                                <Button type="submit" size="sm" disabled={saving}>{saving ? "Saving…" : "Save media"}</Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            )}

            {!records.length && !draft && (
                <p className="text-muted-foreground italic">No media recorded yet.</p>
            )}
            {records.map((record, index) => (
                <Card key={record.id ?? `${record.date}-${index}`} className="transition-all duration-300 border-muted/50 shadow-sm">
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <CardTitle className="flex items-center gap-2 text-base">
                                <ImageIcon className="h-4 w-4 text-primary" />
                                {record.date || "—"}
                            </CardTitle>
                            <div className="flex items-center gap-1">
                                <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-foreground"
                                    onClick={() => startEdit(record)} aria-label="Edit media" title="Edit">
                                    <Pencil className="h-4 w-4" />
                                </Button>
                                <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                    onClick={() => setDeleteRecord(record)} aria-label="Delete media" title="Delete">
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">{record.doctorComment || "—"}</p>
                        {!!imageUrls(record).length && (
                            <div className="flex flex-wrap gap-2">
                                {imageUrls(record).slice(0, 4).map(url => (
                                    <button key={url} type="button" onClick={() => setViewerSrc(url)} aria-label={`View image from ${record.date}`} className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                                        <img src={url} alt="" className="h-16 w-16 rounded-md border object-cover hover:opacity-80 transition-opacity" />
                                    </button>
                                ))}
                                {imageUrls(record).length > 1 && (
                                    <Button variant="outline" size="sm" className="h-16 text-xs" onClick={() => setViewing(record)}>
                                        +{imageUrls(record).length - 1} more
                                    </Button>
                                )}
                            </div>
                        )}
                    </CardContent>
                </Card>
            ))}

            <Dialog open={viewing !== null} onOpenChange={(open) => { if (!open) setViewing(null); }}>
                <DialogContent className="sm:max-w-2xl md:max-w-2xl lg:max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{viewing ? `Media from ${viewing.date || "—"}` : "Media"}</DialogTitle>
                    </DialogHeader>
                    {viewing?.doctorComment && <p className="text-sm text-muted-foreground whitespace-pre-wrap">{viewing.doctorComment}</p>}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {(viewing ? imageUrls(viewing) : []).map(url => (
                            <button key={url} type="button" onClick={() => setViewerSrc(url)} aria-label="View image full screen" className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                                <img src={url} alt="" className="aspect-square w-full rounded-md border object-cover hover:opacity-80 transition-opacity" />
                            </button>
                        ))}
                    </div>
                </DialogContent>
            </Dialog>

            <ImageViewer
                src={viewerSrc ?? ""}
                alt={viewing?.doctorComment || "Media image"}
                isOpen={viewerSrc !== null}
                onClose={() => setViewerSrc(null)}
            />

            <DeleteConfirmationDialog
                open={!!deleteRecord}
                onOpenChange={(open) => !open && setDeleteRecord(null)}
                onConfirm={removeRecord}
                title="Delete media"
                description={deleteRecord ? `Are you sure you want to delete the media from "${deleteRecord.date}"? this action cannot be undone.` : ""}
                isDeleting={isDeleting}
            />
        </div>
    );
}
