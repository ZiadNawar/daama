export interface Appointment {
    id: string;
    patientId: string;
    patientName?: string;
    date: string; // YYYY-MM-DD
    time: string; // HH:mm
    duration: number; // minutes
    type: string;
    status: "scheduled" | "completed" | "cancelled" | "no-show";
    notes?: string;
    chairNumber?: number;
    doctorName?: string;
}

export type CreateAppointmentInput = Omit<Appointment, "id" | "patientName">;
