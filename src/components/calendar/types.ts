
export type ViewMode = "day" | "week" | "month";

export interface CalendarFilters {
  doctorIds: string[];
  treatmentTypes: string[];
  statuses: string[];
}

export interface DoctorTimeBlock {
  id: string;
  doctorId: string;
  doctorName: string;
  /** 0=Sun … 6=Sat; undefined = every day */
  dayOfWeek?: number;
  startHour: number;
  endHour: number;
  treatmentTypes: string[];
  label: string;
  color: string;
}

export const TREATMENT_TYPES = [
  "Cleaning",
  "Whitening",
  "Extraction",
  "Root Canal",
  "Filling",
  "Crown",
  "Orthodontics",
  "Implant",
  "Consultation",
  "X-Ray",
  "Emergency",
  "Other",
] as const;

export const BLOCK_COLORS = [
  { label: "Blue",   value: "bg-blue-200/60 border-blue-400"    },
  { label: "Green",  value: "bg-green-200/60 border-green-400"  },
  { label: "Amber",  value: "bg-amber-200/60 border-amber-400"  },
  { label: "Purple", value: "bg-purple-200/60 border-purple-400"},
  { label: "Rose",   value: "bg-rose-200/60 border-rose-400"    },
  { label: "Teal",   value: "bg-teal-200/60 border-teal-400"    },
] as const;

export interface CalendarEvent {
  id: string;
  start: Date;
  end: Date;
  title: string;
  resourceId?: string | number;
  [key: string]: any;
}

export interface CalendarResource {
  id: string | number;
  title: string;
  [key: string]: any;
}

export interface CalendarProps<TEvent extends CalendarEvent = CalendarEvent, TResource extends CalendarResource = CalendarResource> {
  // State
  date: Date;
  view: ViewMode;
  events: TEvent[];
  resources?: TResource[]; // Optional columns (chairs, rooms, e.g.)

  // Handlers
  onDateChange: (date: Date) => void;
  onViewChange: (view: ViewMode) => void;
  onEventClick?: (event: TEvent) => void;
  onSlotClick?: (date: Date, resourceId?: string | number) => void;
  /** Called after a successful drag-and-drop reschedule */
  onReschedule?: (eventId: string, newDate: string, newTime: string, newChair?: number) => Promise<void>;

  // Customization
  renderEvent?: (event: TEvent) => React.ReactNode;
  renderResourceHeader?: (resource: TResource) => React.ReactNode;
  renderSlot?: (date: Date, resource?: TResource) => React.ReactNode;

  // Configuration
  className?: string;
  enableAI?: boolean;
  onAIQuery?: (query: string) => Promise<any>;
  onOpenPreferences?: () => void;
  onToggleFilterBar?: () => void;
  hasActiveFilters?: boolean;
  showFilterBar?: boolean;
  filterBar?: React.ReactNode;
}
