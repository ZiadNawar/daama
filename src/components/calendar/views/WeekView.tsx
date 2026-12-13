import * as React from "react";
import { Appointment } from "@/types/appointment";
import {
    getWeekDays,
    generateHourSlots,
    formatHour24,
    formatWeekdayShort,
    isToday,
    setHour,
} from "../utils";
import { formatLocalDate } from "@/utils/date-format";

/** Fixed pixel height per hour row (copied from the patient management system). */
const HOUR_HEIGHT_PX = 60;

interface WeekViewProps {
    date: Date;
    events: Appointment[];
    startHour: number;
    endHour: number;
    onEventClick?: (event: Appointment) => void;
    onSlotClick?: (date: Date) => void;
}

export function appointmentStart(event: Appointment): Date {
    const [year, month, day] = event.date.split("-").map(Number);
    const [hour, minute] = event.time.split(":").map(Number);
    return new Date(year, month - 1, day, hour, minute);
}

export function appointmentTitle(event: Appointment): string {
    return event.patientName ? `${event.patientName} · ${event.type}` : event.type;
}

const STATUS_CLASSES: Record<Appointment["status"], string> = {
    scheduled: "bg-primary/10 border-primary/30 hover:bg-primary/20 hover:border-primary/60",
    completed: "bg-green-500/10 border-green-500/40 hover:bg-green-500/20",
    cancelled: "bg-destructive/10 border-destructive/30 opacity-60 line-through",
    "no-show": "bg-muted border-muted-foreground/30 opacity-70",
};

function computeWeekEventStyle(event: Appointment, startHour: number): React.CSSProperties {
    const start = appointmentStart(event);
    const startMin = (start.getHours() - startHour) * 60 + start.getMinutes();
    return {
        top: `${(startMin / 60) * HOUR_HEIGHT_PX}px`,
        height: `${Math.max((event.duration / 60) * HOUR_HEIGHT_PX, 20)}px`,
    };
}

// ── Event block (copied layout; drag rescheduling stays in the cloud system) ──

function WeekEvent({ event, startHour, onEventClick }: {
    event: Appointment;
    startHour: number;
    onEventClick?: (event: Appointment) => void;
}) {
    return (
        <div
            className={`absolute inset-x-0.5 rounded border text-xs overflow-hidden z-mid shadow-sm transition-opacity cursor-pointer ${STATUS_CLASSES[event.status]}`}
            style={computeWeekEventStyle(event, startHour)}
        >
            <div className="p-0.5 h-full overflow-hidden" onClick={(e) => { e.stopPropagation(); onEventClick?.(event); }}>
                <div className="font-medium truncate text-[11px] leading-tight">{appointmentTitle(event)}</div>
                {event.duration >= 30 && (
                    <div className="text-[10px] leading-tight text-foreground/70">
                        {appointmentStart(event).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        {event.doctorName ? ` · ${event.doctorName}` : ""}
                    </div>
                )}
            </div>
        </div>
    );
}

// ── Hour slot cell ───────────────────────────────────────────────────────────

function HourSlotCell({ hour, startHour, slotDate, onSlotClick }: {
    hour: number;
    startHour: number;
    slotDate: Date;
    onSlotClick?: (date: Date) => void;
}) {
    return (
        <div
            className="absolute left-0 right-0 border-b border-muted/40 hover:bg-primary/5 transition-colors cursor-pointer"
            style={{ top: `${(hour - startHour) * HOUR_HEIGHT_PX}px`, height: `${HOUR_HEIGHT_PX}px` }}
            onClick={() => onSlotClick?.(slotDate)}
        />
    );
}

// ── Day column ───────────────────────────────────────────────────────────────

function WeekColumn({ day, hourSlots, startHour, events, onSlotClick, onEventClick }: {
    day: Date;
    hourSlots: number[];
    startHour: number;
    events: Appointment[];
    onSlotClick?: (date: Date) => void;
    onEventClick?: (event: Appointment) => void;
}) {
    const dayString = formatLocalDate(day);
    return (
        <div className="flex-1 border-r last:border-r-0 relative transition-colors">
            {hourSlots.map((hour) => (
                <HourSlotCell
                    key={hour}
                    hour={hour}
                    startHour={startHour}
                    slotDate={setHour(day, hour)}
                    onSlotClick={onSlotClick}
                />
            ))}
            {events.filter(event => event.date === dayString).map((event) => (
                <WeekEvent key={event.id} event={event} startHour={startHour} onEventClick={onEventClick} />
            ))}
        </div>
    );
}

// ── Main WeekView ────────────────────────────────────────────────────────────

export function WeekView({ date, events, startHour, endHour, onEventClick, onSlotClick }: WeekViewProps) {
    const weekDays = getWeekDays(date);
    const hourSlots = generateHourSlots(startHour, endHour);
    const totalHours = endHour - startHour;

    return (
        <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-rounded scrollbar-thumb-muted-foreground/20">
            {/* Header row */}
            <div className="flex min-w-[800px] border-b bg-muted/5">
                <div className="w-16 shrink-0 border-r" />
                {weekDays.map((day, i) => (
                    <div
                        key={i}
                        className={`flex-1 p-2 text-center border-r last:border-r-0 bg-muted/20 ${isToday(day) ? "bg-primary/5" : ""}`}
                    >
                        <div className={`text-sm font-semibold ${isToday(day) ? "text-primary" : ""}`}>
                            {formatWeekdayShort(day)}
                        </div>
                        <div className={`text-xs ${isToday(day) ? "text-primary font-bold" : "text-muted-foreground"}`}>
                            {day.getDate()}
                        </div>
                    </div>
                ))}
            </div>

            {/* Grid body */}
            <div className="flex min-w-[800px] relative" style={{ height: `${totalHours * HOUR_HEIGHT_PX}px` }}>
                {/* Time gutter */}
                <div className="w-16 shrink-0 border-r relative">
                    {hourSlots.map((hour) => (
                        <React.Fragment key={hour}>
                            <div
                                className="absolute right-0 pr-2 text-[10px] text-muted-foreground text-right flex items-start"
                                style={{ top: `${(hour - startHour) * HOUR_HEIGHT_PX}px`, height: `${HOUR_HEIGHT_PX}px` }}
                            >
                                {formatHour24(hour)}
                            </div>
                            <div
                                className="absolute left-0 right-0 border-b border-muted/40"
                                style={{ top: `${(hour - startHour) * HOUR_HEIGHT_PX}px` }}
                            />
                        </React.Fragment>
                    ))}
                </div>

                {/* Day columns */}
                {weekDays.map((day, i) => (
                    <WeekColumn
                        key={i}
                        day={day}
                        hourSlots={hourSlots}
                        startHour={startHour}
                        events={events}
                        onSlotClick={onSlotClick}
                        onEventClick={onEventClick}
                    />
                ))}
            </div>
        </div>
    );
}
