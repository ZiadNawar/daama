import { useEffect, useMemo, useState } from "react";
import { CalendarHeader } from "@/components/calendar/CalendarHeader";
import { WeekView } from "@/components/calendar/views/WeekView";
import { DayView } from "@/components/calendar/views/DayView";
import { MonthView } from "@/components/calendar/views/MonthView";
import { AppointmentForm } from "@/components/presets/forms/appointment-form";
import { ViewMode } from "@/components/calendar/types";
import { generateMonthDays, getWeekEnd, getWeekStart } from "@/components/calendar/utils";
import { listAppointments } from "@/calendar-api";
import { formatLocalDate } from "@/utils/date-format";
import type { Appointment } from "@/types/appointment";
import type { Patient } from "@/types/patient";

const START_HOUR = 9;
const END_HOUR = 17;

/** Calendar page: fetches only the visible range for the current view. */
export function CalendarPage({ patients }: { patients: Patient[] }) {
  const [date, setDate] = useState(() => new Date());
  const [view, setView] = useState<ViewMode>("week");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [creatingAt, setCreatingAt] = useState<Date | null>(null);
  const [editing, setEditing] = useState<Appointment | null>(null);

  const range = useMemo(() => {
    if (view === "day") return { from: formatLocalDate(date), to: formatLocalDate(date) };
    if (view === "month") {
      const days = generateMonthDays(date);
      return { from: formatLocalDate(days[0].date), to: formatLocalDate(days[days.length - 1].date) };
    }
    return { from: formatLocalDate(getWeekStart(date)), to: formatLocalDate(getWeekEnd(date)) };
  }, [date, view]);

  useEffect(() => {
    const controller = new AbortController();
    listAppointments({ fromDate: range.from, toDate: range.to }, controller.signal)
      .then(setAppointments)
      .catch(() => { if (!controller.signal.aborted) setAppointments([]); });
    return () => controller.abort();
  }, [range.from, range.to]);

  const nameById = new Map(patients.map(patient => [patient.id, patient.info.name]));
  const events = appointments.map(appointment => ({
    ...appointment,
    patientName: nameById.get(appointment.patientId),
  }));

  const upsert = (saved: Appointment) => {
    setAppointments(current => [...current.filter(row => row.id !== saved.id), saved]
      .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`)));
  };

  return (
    <div className="p-3 md:p-6 space-y-4 md:space-y-6">
      <CalendarHeader
        date={date}
        view={view}
        onDateChange={setDate}
        onViewChange={setView}
        onNewAppointment={() => { setCreatingAt(new Date(date)); }}
      />
      {view === "day" && (
        <DayView
          date={date}
          events={events}
          startHour={START_HOUR}
          endHour={END_HOUR}
          onEventClick={setEditing}
          onSlotClick={setCreatingAt}
        />
      )}
      {view === "week" && (
        <WeekView
          date={date}
          events={events}
          startHour={START_HOUR}
          endHour={END_HOUR}
          onEventClick={setEditing}
          onSlotClick={setCreatingAt}
        />
      )}
      {view === "month" && (
        <MonthView
          date={date}
          events={events}
          onEventClick={setEditing}
          onSlotClick={setCreatingAt}
        />
      )}
      {(creatingAt || editing) && (
        <AppointmentForm
          patients={patients}
          appointment={editing ?? undefined}
          preset={creatingAt ?? undefined}
          onClose={() => { setCreatingAt(null); setEditing(null); }}
          onSaved={(saved) => { upsert(saved); setCreatingAt(null); setEditing(null); }}
          onDeleted={(id) => { setAppointments(current => current.filter(row => row.id !== id)); setCreatingAt(null); setEditing(null); }}
        />
      )}
    </div>
  );
}
