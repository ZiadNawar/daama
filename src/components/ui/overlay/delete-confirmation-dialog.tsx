"use client";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/overlay/dialog";
import { Button } from "@/components/ui/primitives/button";

interface DeleteConfirmationDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirm: () => void;
    title?: string;
    description?: string;
    isDeleting?: boolean;
    className?: string;
}

/**
 * Delete confirmation modeled on the patient management system's
 * component, built on the Radix Dialog primitive so clicking the
 * whole backdrop (outside the dialog) dismisses it, unlike the
 * source's AlertDialog which deliberately blocks outside-click close.
 */
export function DeleteConfirmationDialog({
    open,
    onOpenChange,
    onConfirm,
    title = "Are you sure?",
    description = "This action cannot be undone. This will permanently delete the record.",
    isDeleting = false,
    className,
}: DeleteConfirmationDialogProps) {
    const dismiss = () => { if (!isDeleting) onOpenChange(false); };
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className={className}
                onPointerDownOutside={dismiss}
                onInteractOutside={dismiss}
            >
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <Button variant="outline" size="sm" disabled={isDeleting} onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button
                        variant="destructive" size="sm"
                        onClick={(e) => {
                            e.preventDefault();
                            onConfirm();
                        }}
                        disabled={isDeleting}
                    >
                        {isDeleting ? "Deleting..." : "Delete"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
