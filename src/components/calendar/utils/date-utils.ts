import { formatLocalDate } from "@/utils/date-format";
/**
 * Pure date utility functions for calendar operations
 * Single Responsibility: Date comparisons and arithmetic
 */

/**
 * Check if a date is today
 */
export function isToday(date: Date): boolean {
    const today = new Date();
    return (
        date.getDate() === today.getDate() &&
        date.getMonth() === today.getMonth() &&
        date.getFullYear() === today.getFullYear()
    );
}

/**
 * Check if two dates are the same day
 */
export function isSameDay(date1: Date, date2: Date): boolean {
    return (
        date1.getDate() === date2.getDate() &&
        date1.getMonth() === date2.getMonth() &&
        date1.getFullYear() === date2.getFullYear()
    );
}

/**
 * Add or subtract days from a date
 */
export function addDays(date: Date, days: number): Date {
    const newDate = new Date(date);
    newDate.setDate(newDate.getDate() + days);
    return newDate;
}

/**
 * Add or subtract weeks from a date
 */
export function addWeeks(date: Date, weeks: number): Date {
    return addDays(date, weeks * 7);
}

/**
 * Add or subtract months from a date
 */
export function addMonths(date: Date, months: number): Date {
    const newDate = new Date(date);
    newDate.setMonth(newDate.getMonth() + months);
    return newDate;
}

/**
 * Get the start of the week (Sunday) for a given date
 */
export function getWeekStart(date: Date): Date {
    const start = new Date(date);
    start.setDate(start.getDate() - start.getDay());
    start.setHours(0, 0, 0, 0);
    return start;
}

/**
 * Get the end of the week (Saturday) for a given date
 */
export function getWeekEnd(date: Date): Date {
    const start = getWeekStart(date);
    return addDays(start, 6);
}

/**
 * Get the first day of the month
 */
export function getMonthStart(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), 1);
}

/**
 * Get the last day of the month
 */
export function getMonthEnd(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

/**
 * Get all 7 days of the week for a given date
 */
export function getWeekDays(date: Date): Date[] {
    const start = getWeekStart(date);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/**
 * Get the number of days in a month
 */
export function getDaysInMonth(date: Date): number {
    return getMonthEnd(date).getDate();
}

/**
 * Get ISO date string (YYYY-MM-DD)
 */
export function getDateString(date: Date): string {
    return formatLocalDate(date);
}

/**
 * Set time on a date to specific hour
 */
export function setHour(date: Date, hour: number): Date {
    const newDate = new Date(date);
    newDate.setHours(hour, 0, 0, 0);
    return newDate;
}
