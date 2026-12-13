import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/primitives/button";
import { Input } from "@/components/ui/inputs/input";
import { Textarea } from "@/components/ui/inputs/textarea";
import { Badge } from "@/components/ui/feedback/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/inputs/select";
import { Check, Pencil, Plus, X } from "lucide-react";

interface InlineFieldProps {
    label: string;
    /** Current value (also the form's initial value). */
    value: string;
    /** How the value reads in view mode; defaults to value, or "—" when empty. */
    displayValue?: string;
    type?: "text" | "email" | "tel" | "date" | "number" | "select" | "textarea";
    options?: { value: string; label: string }[];
    required?: boolean;
    /** Derived values (e.g. Age from date of birth) are shown without a pencil. */
    readOnly?: boolean;
    /** Open in edit mode on mount (e.g. arriving from the list Edit action). */
    autoEdit?: boolean;
    /** Omit for read-only (derived) fields. */
    onSave?: (value: string) => Promise<void>;
}

/**
 * One field, edited in place: pencil next to the label turns just this
 * value into an input; Enter/Save commits, Esc/Cancel reverts.
 */
export function InlineField({
    label, value, displayValue, type = "text", options, required, readOnly, autoEdit, onSave,
}: InlineFieldProps) {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(value);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const autoEdited = useRef(false);

    useEffect(() => {
        if (autoEdit && !autoEdited.current) {
            autoEdited.current = true;
            setDraft(value);
            setEditing(true);
        }
        // Only the arrival signal matters, not later value changes.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [autoEdit]);

    function startEditing() {
        setDraft(value);
        setError("");
        setEditing(true);
    }

    async function submit(event: FormEvent) {
        event.preventDefault();
        if (saving) return;
        setSaving(true);
        setError("");
        try {
            await onSave?.(draft.trim());
            setEditing(false);
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not save.");
        } finally {
            setSaving(false);
        }
    }

    if (!editing) {
        return (
            <div className="space-y-2 group/field">
                <p className="text-sm font-medium flex items-center gap-1">
                    {label}
                    {!readOnly && (
                        <Button
                            variant="ghost" size="icon-sm"
                            className="h-6 w-6 text-muted-foreground hover:text-foreground opacity-60 lg:opacity-0 lg:group-hover/field:opacity-100 focus-visible:opacity-100 transition-opacity"
                            onClick={startEditing}
                            aria-label={`Edit ${label}`} title={`Edit ${label}`}
                        >
                            <Pencil className="h-3.5 w-3.5" />
                        </Button>
                    )}
                </p>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                    {displayValue ?? (value || "—")}
                </p>
            </div>
        );
    }

    return (
        <form className="space-y-2" onSubmit={submit} autoComplete="off">
            <p className="text-sm font-medium flex items-center gap-1">
                {label}
                <span className="flex items-center gap-0.5 ml-1">
                    <Button type="submit" variant="ghost" size="icon-sm" className="h-6 w-6 text-primary hover:text-primary" disabled={saving} aria-label={`Save ${label}`} title="Save">
                        <Check className="h-3.5 w-3.5" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon-sm" className="h-6 w-6 text-muted-foreground hover:text-foreground" disabled={saving}
                        onClick={() => setEditing(false)} aria-label={`Cancel editing ${label}`} title="Cancel">
                        <X className="h-3.5 w-3.5" />
                    </Button>
                </span>
            </p>
            {type === "select" ? (
                <Select
                    value={draft || "__none"}
                    onValueChange={value => setDraft(value === "__none" ? "" : value)}
                    required={required}
                >
                    <SelectTrigger className="w-full" autoFocus><SelectValue /></SelectTrigger>
                    <SelectContent>
                        {(options ?? []).map(option => (
                            <SelectItem key={option.value || "__none"} value={option.value || "__none"}>{option.label}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            ) : type === "textarea" ? (
                <Textarea
                    name="field_value" required={required} autoFocus rows={3} value={draft}
                    onChange={event => setDraft(event.target.value)}
                    onKeyDown={event => { if (event.key === "Escape") setEditing(false); }}
                />
            ) : (
                <Input
                    name="field_value" type={type} required={required} autoFocus value={draft}
                    onChange={event => setDraft(event.target.value)}
                    onKeyDown={event => { if (event.key === "Escape") setEditing(false); }}
                />
            )}
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </form>
    );
}

interface ListInlineFieldProps {
    label: string;
    values: string[];
    autoEdit?: boolean;
    /** Omit for read-only (derived) fields. */
    onSave?: (values: string[]) => Promise<void>;
}

/**
 * List field edited as chips: type a value and press Enter (or comma)
 * to add a chip, × on a chip removes it, Backspace on an empty input
 * removes the last chip. Save/Cancel commit or revert the whole list.
 */
export function ListInlineField({ label, values, autoEdit, onSave }: ListInlineFieldProps) {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState<string[]>(values);
    const [text, setText] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const autoEdited = useRef(false);

    useEffect(() => {
        if (autoEdit && !autoEdited.current) {
            autoEdited.current = true;
            setDraft(values);
            setText("");
            setEditing(true);
        }
        // Only the arrival signal matters.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [autoEdit]);

    function startEditing() {
        setDraft(values);
        setText("");
        setError("");
        setEditing(true);
    }

    function commitText() {
        const value = text.trim().replace(/,$/, "");
        if (value) {
            setDraft(current => current.includes(value) ? current : [...current, value]);
            setText("");
        }
    }

    function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === "Enter" || event.key === ",") {
            event.preventDefault();
            commitText();
        } else if (event.key === "Backspace" && !text) {
            setDraft(current => current.slice(0, -1));
        } else if (event.key === "Escape") {
            setEditing(false);
        }
    }

    async function assistSubmit(event: FormEvent) {
        event.preventDefault();
        if (saving) return;
        const pending = text.trim().replace(/,$/, "");
        const final = pending && !draft.includes(pending) ? [...draft, pending] : draft;
        setSaving(true);
        setError("");
        try {
            await onSave?.(final);
            setEditing(false);
            setText("");
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not save.");
        } finally {
            setSaving(false);
        }
    }

    if (!editing) {
        return (
            <div className="space-y-2 group/field">
                <p className="text-sm font-medium flex items-center gap-1">
                    {label}
                    <Button
                        variant="ghost" size="icon-sm"
                        className="h-6 w-6 text-muted-foreground hover:text-foreground opacity-60 lg:opacity-0 lg:group-hover/field:opacity-100 focus-visible:opacity-100 transition-opacity"
                        onClick={startEditing}
                        aria-label={`Edit ${label}`} title={`Edit ${label}`}
                    >
                        <Pencil className="h-3.5 w-3.5" />
                    </Button>
                </p>
                {values.length ? (
                    <div className="flex flex-wrap gap-1.5">
                        {values.map(value => (
                            <Badge key={value} variant="secondary" className="text-sm py-0.5 px-2">{value}</Badge>
                        ))}
                    </div>
                ) : (
                    <p className="text-sm text-muted-foreground italic">None recorded</p>
                )}
            </div>
        );
    }

    return (
        <form className="space-y-2" onSubmit={assistSubmit} autoComplete="off">
            <p className="text-sm font-medium flex items-center gap-1">
                {label}
                <span className="flex items-center gap-0.5 ml-1">
                    <Button type="submit" variant="ghost" size="icon-sm" className="h-6 w-6 text-primary hover:text-primary" disabled={saving} aria-label={`Save ${label}`} title="Save">
                        <Check className="h-3.5 w-3.5" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon-sm" className="h-6 w-6 text-muted-foreground hover:text-foreground" disabled={saving}
                        onClick={() => setEditing(false)} aria-label={`Cancel editing ${label}`} title="Cancel">
                        <X className="h-3.5 w-3.5" />
                    </Button>
                </span>
            </p>
            <div className="flex flex-wrap items-center gap-1.5 rounded-md border border-input bg-transparent px-2 py-1.5 shadow-xs focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-[3px]">
                {draft.map(value => (
                    <Badge key={value} variant="secondary" className="text-sm py-0.5 pl-2 pr-1 gap-1">
                        {value}
                        <button
                            type="button"
                            className="inline-flex items-center justify-center rounded-full hover:bg-muted-foreground/20"
                            onClick={() => setDraft(current => current.filter(item => item !== value))}
                            aria-label={`Remove ${value}`}
                        >
                            <X className="h-3 w-3" />
                        </button>
                    </Badge>
                ))}
                <input
                    value={text}
                    onChange={event => setText(event.target.value)}
                    onKeyDown={onKeyDown}
                    onBlur={commitText}
                    placeholder={draft.length ? "" : "Type and press Enter"}
                    className="min-w-[120px] flex-1 bg-transparent outline-none text-sm placeholder:text-muted-foreground"
                    aria-label={label}
                />
                <Button
                    type="button" variant="ghost" size="icon-sm"
                    className="h-6 w-6 shrink-0 text-muted-foreground hover:text-foreground"
                    onClick={commitText}
                    aria-label={`Add to ${label}`} title="Add"
                >
                    <Plus className="h-4 w-4" />
                </Button>
            </div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </form>
    );
}
