import * as React from "react";
import { Appointment } from "@/types/appointment";
import { generateHourSlots, formatHour24, setHour } from "../utils";
import { formatLocalDate } from "@/utils/date-format";
import { appointmentStart, appointmentTitle } from "./WeekView";

/** Height in pixels for each hour row (copied from the patient management system). */
const HOUR_HEIGHT_PX = 80;

interface DayViewProps {
    date: Date;
    events: Appointment[];
    startHour: number;
    endHour: number;
    onEventClick?: (event: Appointment) => void;
    onSlotClick?: (date: Date) => void;
}

const STATUS_CLASSES: Record<Appointment["status"], string> = {
    scheduled: "bg-primary/10 border-primary/30 hover:bg-primary/20 hover:border-primary/60",
    completed: "bg-green-500/10 border-green-500/40 hover:bg-green-500/20",
    cancelled: "bg-destructive/10 border-destructive/30 opacity-60 line-through",
    "no-show": "bg-muted border-muted-foreground/30 opacity-70",
};

function computeEventStyle(event: Appointment, startHour: number): React.CSSProperties {
    const start = appointmentStart(event);
    const startMinutesFromGridStart = (start.getHours() - startHour) * 60 + start.getMinutes();
    return {
        top: `${(startMinutesFromGridStart / 60) * HOUR_HEIGHT_PX}px`,
        height: `${Math.max((event.duration / 60) * HOUR_HEIGHT_PX, 22)}px`,
    };
}

/** Single-day timeline, copied layout from the patient management system. */
export function DayView({ date, events, startHour, endHour, onEventClick, onSlotClick }: DayViewProps) {
    const hourSlots = generateHourSlots(startHour, endHour);
    const totalHours = endHour - startHour;
    const dayString = formatLocalDate(date);
    const dayEvents = events.filter(event => event.date === dayString);

    return (
        <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-rounded scrollbar-thumb-muted-foreground/20">
            <div className="flex min-w-[400px] relative" style={{ height: `${totalHours * HOUR_HEIGHT_PX}px` }}>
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

                {/* Day column */}
                <div className="flex-1 border-r relative">
                    {hourSlots.map((hour) => (
                        <div
                            key={hour}
                            className="absolute left-0 right-0 border-b border-muted/40 hover:bg-primary/5 transition-colors cursor-pointer"
                            style={{ top: `${(hour - startHour) * HOUR_HEIGHT_PX}px`, height: `${HOUR_HEIGHT_PX}px` }}
                            onClick={() => onSlotClick?.(setHour(date, hour))}
                        />
                    ))}
                    {dayEvents.map((event) => {
                        const start = appointmentStart(event);
                        const end = new Date(start.getTime() + event.duration * 60_000);
                        return (
                            <div
                                key={event.id}
                                className={`absolute inset-x-1 rounded border text-xs overflow-hidden z-mid shadow-sm cursor-pointer ${STATUS_CLASSES[event.status]}`}
                                style={computeEventStyle(event, startHour)}
                                onClick={(e) => { e.stopPropagation(); onEventClick?.(event); }}
                            >
                                <div className="p-1 h-full overflow-hidden">
                                    <div className="font-semibold truncate">{appointmentTitle(event)}</div>
                                    {event.duration >= 30 && (
                                        <div className="text-[10px] text-foreground/70">
                                            {start.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                            {" – "}
                                            {end.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                            {event.doctorName ? ` · ${event.doctorName}` : ""}
                                        </div>
                                    )}
                                    {event.duration >= 45 && event.notes && <div className="text-[10px] text-foreground/70 truncate">{event.notes}</div>}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
