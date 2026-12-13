import { Button } from "@/components/ui/primitives/button";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { ViewMode } from "@/components/calendar/types";
import { formatDayHeader, formatMonthHeader, formatWeekHeader } from "@/components/calendar/utils";
import { addDays, addMonths } from "@/components/calendar/utils";

interface CalendarHeaderProps {
    date: Date;
    view: ViewMode;
    onDateChange: (date: Date) => void;
    onViewChange: (view: ViewMode) => void;
    onNewAppointment: () => void;
}

/**
 * Calendar header, copied from the patient management system.
 * AI, filters, and preferences controls are cloud-only and omitted;
 * the view selector is a native select (Radix Select stays in the cloud).
 */
export function CalendarHeader({ date, view, onDateChange, onViewChange, onNewAppointment }: CalendarHeaderProps) {
    const navigate = (direction: 1 | -1) => {
        switch (view) {
            case "day": return onDateChange(addDays(date, direction));
            case "week": return onDateChange(addDays(date, direction * 7));
            case "month": return onDateChange(addMonths(date, direction));
        }
    };

    const formatDate = () => {
        switch (view) {
            case "day": return formatDayHeader(date);
            case "month": return formatMonthHeader(date);
            case "week": return formatWeekHeader(date);
            default: return "";
        }
    };

    return (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-1">
            {/* ── Left: date nav ─────────────────────────────────── */}
            <div className="flex items-center gap-2 md:gap-4 flex-wrap">
                <h2 className="text-xl md:text-2xl font-semibold min-w-[200px]">
                    {formatDate()}
                </h2>
                <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => navigate(-1)}>
                        <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => onDateChange(new Date())} className="text-xs md:text-sm">
                        Today
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => navigate(1)}>
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            {/* ── Right: controls ────────────────────────────────── */}
            <div className="flex flex-wrap items-center gap-2 md:gap-3 w-full sm:w-auto">
                <Button size="sm" onClick={onNewAppointment} className="text-xs md:text-sm">
                    <Plus className="h-4 w-4 mr-1.5" />
                    New appointment
                </Button>

                {/* View selector */}
                <select
                    value={view}
                    onChange={(e) => onViewChange(e.target.value as ViewMode)}
                    aria-label="Calendar view"
                    className="w-28 md:w-32 text-xs md:text-sm h-8 border border-input rounded-md bg-transparent px-2 shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
                >
                    <option value="day">Day View</option>
                    <option value="week">Week View</option>
                    <option value="month">Month View</option>
                </select>
            </div>
        </div>
    );
}
