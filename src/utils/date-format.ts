/**
 * Safely formats a local Date to YYYY-MM-DD string
 * @param date The date to format (defaults to current date)
 * @returns String in YYYY-MM-DD format based on local timezone
 */
export function formatLocalDate(date: Date = new Date()): string {
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}
