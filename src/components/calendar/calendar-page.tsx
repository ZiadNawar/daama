import { useState } from "react";
import { CalendarHeader } from "@/components/calendar/CalendarHeader";
import { WeekView } from "@/components/calendar/views/WeekView";
import { DayView } from "@/components/calendar/views/DayView";
import { MonthView } from "@/components/calendar/views/MonthView";
import { AppointmentForm } from "@/components/presets/forms/appointment-form";
import { ViewMode } from "@/components/calendar/types";
import type { Appointment } from "@/types/appointment";
import type { Patient } from "@/types/patient";

const START_HOUR = 9;
const END_HOUR = 17;

/** Calendar page with the patient management system's header and views. */
export function CalendarPage({ patients, appointments, onSaved, onDeleted }: {
  patients: Patient[];
  appointments: Appointment[];
  onSaved: (appointment: Appointment) => void;
  onDeleted: (id: string) => void;
}) {
  const [date, setDate] = useState(() => new Date());
  const [view, setView] = useState<ViewMode>("week");
  const [creatingAt, setCreatingAt] = useState<Date | null>(null);
  const [editing, setEditing] = useState<Appointment | null>(null);

  const nameById = new Map(patients.map(patient => [patient.id, patient.info.name]));
  const events = appointments.map(appointment => ({
    ...appointment,
    patientName: nameById.get(appointment.patientId),
  }));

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
          onSaved={(saved) => { onSaved(saved); setCreatingAt(null); setEditing(null); }}
          onDeleted={(id) => { onDeleted(id); setCreatingAt(null); setEditing(null); }}
        />
      )}
    </div>
  );
}
