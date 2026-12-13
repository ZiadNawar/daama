"use client";

import * as React from "react";
import { X, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/primitives/button";
import { createPortal } from "react-dom";

interface ImageViewerProps {
    src: string;
    alt?: string;
    isOpen: boolean;
    onClose: () => void;
}

export function ImageViewer({ src, alt = "Image", isOpen, onClose }: ImageViewerProps) {
    const [scale, setScale] = React.useState(1);
    const [position, setPosition] = React.useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = React.useState(false);
    const [dragStart, setDragStart] = React.useState({ x: 0, y: 0 });



    React.useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
                onClose();
            }
        };

        if (isOpen) {
            // Use capture to ensuring we catch it before Radix UI or others
            window.addEventListener("keydown", handleKeyDown, { capture: true });
            document.body.style.overflow = "hidden";
        }

        return () => {
            window.removeEventListener("keydown", handleKeyDown, { capture: true });
            document.body.style.overflow = "";
        };
    }, [isOpen, onClose]);

    // Reset state when opening
    React.useEffect(() => {
        if (isOpen) {
            setScale(1);
            setPosition({ x: 0, y: 0 });
        }
    }, [isOpen]);

    const handleWheel = (e: React.WheelEvent) => {
        e.stopPropagation();
        if (e.ctrlKey || e.metaKey) return; // Let browser handle browser zoom
        const delta = e.deltaY * -0.01;
        const newScale = Math.min(Math.max(1, scale + delta), 4);
        setScale(newScale);
    };

    const handleMouseDown = (e: React.MouseEvent) => {
        if (scale > 1) {
            setIsDragging(true);
            setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
        }
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (isDragging && scale > 1) {
            setPosition({
                x: e.clientX - dragStart.x,
                y: e.clientY - dragStart.y,
            });
        }
    };

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    if (!isOpen || !src || src === "") return null;

    // Use portal to break out of any stacking contexts (e.g. Dialogs, Drawers)
    if (typeof document === 'undefined') return null;

    return createPortal(
        <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={(e) => {
                e.stopPropagation();
                e.nativeEvent.stopImmediatePropagation();
                onClose();
            }}
            onPointerDown={(e) => {
                e.stopPropagation(); // Prevent Radix "pointerDownOutside"
            }}
        >
            <div
                className="relative w-full h-full flex items-center justify-center p-4 md:p-10"
                onClick={(e) => {
                    e.stopPropagation();
                    e.nativeEvent.stopImmediatePropagation();
                }}
            >
                <Button
                    variant="ghost"
                    size="icon"
                    className="absolute right-4 top-4 z-50 rounded-full text-white/70 hover:bg-white/10 hover:text-white md:right-8 md:top-8"
                    onClick={(e) => {
                        e.stopPropagation();
                        onClose();
                    }}
                >
                    <X className="h-6 w-6" />
                    <span className="sr-only">Close</span>
                </Button>

                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 z-50 bg-black/50 p-2 rounded-full backdrop-blur-md"
                    onClick={(e) => e.stopPropagation()}
                >
                    <Button
                        variant="ghost"
                        size="icon"
                        className="text-white hover:bg-white/20 h-8 w-8 rounded-full"
                        onClick={(e) => {
                            e.stopPropagation();
                            setScale(s => Math.min(s + 0.5, 4));
                        }}
                    >
                        <ZoomIn className="h-4 w-4" />
                    </Button>
                    <span className="text-white text-xs min-w-[3ch] text-center">{Math.round(scale * 100)}%</span>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="text-white hover:bg-white/20 h-8 w-8 rounded-full"
                        onClick={(e) => {
                            e.stopPropagation();
                            setScale(s => Math.max(s - 0.5, 1));
                        }}
                    >
                        <ZoomOut className="h-4 w-4" />
                    </Button>
                </div>

                <div
                    className="relative max-w-full max-h-full overflow-hidden flex items-center justify-center"
                    onWheel={handleWheel}
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                    onClick={(e) => e.stopPropagation()}
                    style={{ cursor: scale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default' }}
                >
                    <div
                        style={{
                            transform: `scale(${scale}) translate(${position.x / scale}px, ${position.y / scale}px)`,
                            transition: isDragging ? 'none' : 'transform 0.2s ease-out'
                        }}
                        className="flex items-center justify-center"
                    >
                        {/* next/image requires fixed dimensions or a sized parent; this viewer needs the
                            image to size itself to its natural aspect ratio within the viewport. */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={src}
                            alt={alt}
                            className="max-h-[85vh] w-auto h-auto object-contain select-none pointer-events-none"
                        />
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
}
