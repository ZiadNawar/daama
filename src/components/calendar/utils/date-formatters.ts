/**
 * Date formatting functions for calendar display
 * Single Responsibility: Format dates for different view types
 */

/**
 * Format date for day view header
 * Example: "Monday, January 1, 2024"
 */
export function formatDayHeader(date: Date): string {
    return date.toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
    });
}

/**
 * Format date for month view header
 * Example: "January 2024"
 */
export function formatMonthHeader(date: Date): string {
    return date.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
    });
}

/**
 * Format date range for week view header
 * Example: "Dec 24 - Dec 30, 2024"
 */
export function formatWeekHeader(date: Date): string {
    const start = new Date(date);
    start.setDate(start.getDate() - start.getDay());
    const end = new Date(start);
    end.setDate(end.getDate() + 6);

    return `${start.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric"
    })} - ${end.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
    })}`;
}

/**
 * Format hour as 24-hour time
 * Example: "08:00"
 */
export function formatHour24(hour: number): string {
    return `${hour.toString().padStart(2, '0')}:00`;
}

/**
 * Format hour as 12-hour time
 * Example: "8:00 AM"
 */
export function formatHour12(hour: number): string {
    if (hour === 0) return "12:00 AM";
    if (hour === 12) return "12:00 PM";
    if (hour < 12) return `${hour}:00 AM`;
    return `${hour - 12}:00 PM`;
}

/**
 * Format time range
 * Example: "9:00 AM - 5:00 PM"
 */
export function formatTimeRange(start: Date, end: Date): string {
    const startHour = start.getHours();
    const startMinute = start.getMinutes();
    const endHour = end.getHours();
    const endMinute = end.getMinutes();

    const formatTime = (hour: number, minute: number) => {
        const period = hour >= 12 ? "PM" : "AM";
        const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
        const displayMinute = minute.toString().padStart(2, '0');
        return `${displayHour}:${displayMinute} ${period}`;
    };

    return `${formatTime(startHour, startMinute)} - ${formatTime(endHour, endMinute)}`;
}

/**
 * Format short weekday name
 * Example: "Mon", "Tue"
 */
export function formatWeekdayShort(date: Date): string {
    return date.toLocaleDateString("en-US", { weekday: "short" });
}

/**
 * Format short month and day
 * Example: "Jan 15"
 */
export function formatMonthDayShort(date: Date): string {
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
