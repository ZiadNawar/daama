/**
 * Calendar-specific helper functions
 * Single Responsibility: Generate calendar grids and filter events
 */

import { CalendarEvent } from "../types";
import { getDateString, getMonthStart, getDaysInMonth, addDays } from "./date-utils";

/**
 * Generate array of days for month view, including padding days from adjacent months
 */
export function generateMonthDays(date: Date): Array<{ date: Date; isCurrentMonth: boolean }> {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const daysInMonth = getDaysInMonth(date);
    const startingDayOfWeek = firstDay.getDay();

    const days: Array<{ date: Date; isCurrentMonth: boolean }> = [];

    // Previous month filler
    for (let i = 0; i < startingDayOfWeek; i++) {
        const prevMonthDay = new Date(year, month, -startingDayOfWeek + i + 1);
        days.push({ date: prevMonthDay, isCurrentMonth: false });
    }

    // Current month
    for (let i = 1; i <= daysInMonth; i++) {
        days.push({ date: new Date(year, month, i), isCurrentMonth: true });
    }

    // Next month filler to complete 6 weeks (42 days)
    const remainingDays = 42 - days.length;
    for (let i = 1; i <= remainingDays; i++) {
        days.push({ date: new Date(year, month + 1, i), isCurrentMonth: false });
    }

    return days;
}

/**
 * Generate array of hour slots for day/week views
 */
export function generateHourSlots(startHour: number, endHour: number): number[] {
    return Array.from({ length: endHour - startHour }, (_, i) => i + startHour);
}

/**
 * Filter events for a specific date
 */
export function filterEventsByDate<T extends CalendarEvent>(
    events: T[],
    date: Date
): T[] {
    const dateString = getDateString(date);
    return events.filter((event) => getDateString(event.start) === dateString);
}

/**
 * Filter events for a specific hour
 */
export function filterEventsByHour<T extends CalendarEvent>(
    events: T[],
    hour: number
): T[] {
    return events.filter((event) => event.start.getHours() === hour);
}

/**
 * Filter events for a specific date and hour
 */
export function filterEventsByDateAndHour<T extends CalendarEvent>(
    events: T[],
    date: Date,
    hour: number
): T[] {
    const dateString = getDateString(date);
    return events.filter(
        (event) =>
            getDateString(event.start) === dateString &&
            event.start.getHours() === hour
    );
}

/**
 * Filter events for a specific resource
 */
export function filterEventsByResource<T extends CalendarEvent>(
    events: T[],
    resourceId: string | number
): T[] {
    return events.filter((event) => event.resourceId === resourceId);
}

/**
 * Filter events by date, hour, and resource
 */
export function filterEventsByDateHourAndResource<T extends CalendarEvent>(
    events: T[],
    date: Date,
    hour: number,
    resourceId: string | number
): T[] {
    const dateString = getDateString(date);
    return events.filter(
        (event) =>
            event.resourceId === resourceId &&
            getDateString(event.start) === dateString &&
            event.start.getHours() === hour
    );
}

/**
 * Get events count for a specific date
 */
export function getEventsCount<T extends CalendarEvent>(
    events: T[],
    date: Date
): number {
    return filterEventsByDate(events, date).length;
}
