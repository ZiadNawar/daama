import * as React from "react";
import { Appointment } from "@/types/appointment";
import { generateMonthDays, isToday, formatWeekdayShort } from "../utils";
import { formatLocalDate } from "@/utils/date-format";
import { appointmentTitle } from "./WeekView";

interface MonthViewProps {
    date: Date;
    events: Appointment[];
    onEventClick?: (event: Appointment) => void;
    onSlotClick?: (date: Date) => void;
}

const STATUS_DOT_COLORS: Record<string, string> = {
    scheduled: "bg-primary",
    completed: "bg-green-500",
    cancelled: "bg-destructive",
    "no-show": "bg-muted-foreground",
};

/** Compact dot strip — up to 5 dots then a "+N" badge (copied from the patient management system). */
function DotStrip({ events }: { events: Appointment[] }) {
    const visible = events.slice(0, 5);
    const overflow = events.length - visible.length;
    return (
        <div className="flex items-center gap-0.5 flex-wrap mt-1">
            {visible.map((e) => (
                <span
                    key={e.id}
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${STATUS_DOT_COLORS[e.status] ?? "bg-primary"}`}
                />
            ))}
            {overflow > 0 && (
                <span className="text-[9px] text-muted-foreground leading-none ml-0.5">
                    +{overflow}
                </span>
            )}
        </div>
    );
}

/** Month grid, copied layout from the patient management system (no popover). */
export function MonthView({ date, events, onEventClick, onSlotClick }: MonthViewProps) {
    const days = generateMonthDays(date);
    const weekdays = [0, 1, 2, 3, 4, 5, 6].map(day => {
        const probe = new Date(2024, 0, day + 7); // a known Sunday-start week
        return formatWeekdayShort(probe);
    });

    return (
        <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-rounded scrollbar-thumb-muted-foreground/20">
            <div className="min-w-[700px]">
                <div className="grid grid-cols-7 border-b bg-muted/5">
                    {weekdays.map((label, i) => (
                        <div key={i} className="p-2 text-center text-sm font-semibold border-r last:border-r-0 bg-muted/20">
                            {label}
                        </div>
                    ))}
                </div>
                <div className="grid grid-cols-7">
                    {days.map((day, i) => {
                        const dayString = formatLocalDate(day.date);
                        const dayEvents = events
                            .filter(event => event.date === dayString)
                            .sort((a, b) => a.time.localeCompare(b.time));
                        return (
                            <div
                                key={i}
                                className={`min-h-[96px] p-1.5 border-b border-r [&:nth-child(7n)]:border-r-0 transition-colors hover:bg-primary/5 cursor-pointer ${
                                    day.isCurrentMonth ? "" : "bg-muted/10 text-muted-foreground"
                                } ${isToday(day.date) ? "bg-primary/5" : ""}`}
                                onClick={() => onSlotClick?.(day.date)}
                            >
                                <div className={`text-xs ${isToday(day.date) ? "text-primary font-bold" : "font-medium"}`}>
                                    {day.date.getDate()}
                                </div>
                                <DotStrip events={dayEvents} />
                                <div className="mt-1 space-y-0.5">
                                    {dayEvents.slice(0, 2).map(event => (
                                        <div
                                            key={event.id}
                                            title={`${event.time} ${appointmentTitle(event)}`}
                                            className="text-[10px] truncate rounded bg-primary/10 border border-primary/20 px-1 py-px"
                                            onClick={(e) => { e.stopPropagation(); onEventClick?.(event); }}
                                        >
                                            {event.time} {appointmentTitle(event)}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
