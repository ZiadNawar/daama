/**
 * Barrel export for calendar utilities
 * Provides clean import paths for consumer components
 */

// Date utilities
export {
    isToday,
    isSameDay,
    addDays,
    addWeeks,
    addMonths,
    getWeekStart,
    getWeekEnd,
    getMonthStart,
    getMonthEnd,
    getWeekDays,
    getDaysInMonth,
    getDateString,
    setHour,
} from "./date-utils";

// Date formatters
export {
    formatDayHeader,
    formatMonthHeader,
    formatWeekHeader,
    formatHour24,
    formatHour12,
    formatTimeRange,
    formatWeekdayShort,
    formatMonthDayShort,
} from "./date-formatters";

// Calendar helpers
export {
    generateMonthDays,
    generateHourSlots,
    filterEventsByDate,
    filterEventsByHour,
    filterEventsByDateAndHour,
    filterEventsByResource,
    filterEventsByDateHourAndResource,
    getEventsCount,
} from "./calendar-helpers";
