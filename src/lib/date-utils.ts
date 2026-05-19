/**
 * Simple date utilities for UTC+1 timezone (Europe/Paris)
 * 
 * Just add timeZone: 'Europe/Paris' to your date formatting!
 */

/**
 * Format date with time - converts UTC to Paris timezone
 * Use this for displaying dates with time in the application
 */
export function formatDate(dateString?: string): string {
    if (!dateString) return 'Date inconnue'
    try {
        // Ensure the date string is treated as UTC if it doesn't have timezone info
        // If it ends with Z or has timezone, Date will parse it correctly
        // Otherwise, we assume it's UTC and append Z
        let dateStr = dateString
        if (!dateStr.includes('Z') && !dateStr.includes('+') && !dateStr.includes('-', 10)) {
            // If no timezone info, assume UTC
            dateStr = dateStr.endsWith('Z') ? dateStr : dateStr + 'Z'
        }
        
        const date = new Date(dateStr)
        
        // Use toLocaleString with explicit timezone conversion to Paris
        return date.toLocaleString('fr-FR', {
            timeZone: 'Europe/Paris',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
        })
    } catch {
        return dateString
    }
}

/**
 * Format date only (no time) - use this for simple date display
 */
export function formatDateOnly(dateString?: string): string {
    if (!dateString) return 'Date inconnue'
    try {
        return new Date(dateString).toLocaleDateString('fr-FR', {
            timeZone: 'Europe/Paris'
        })
    } catch {
        return dateString
    }
}

/**
 * Get year only - use this to extract year
 */
export function getYear(dateString?: string): string {
    if (!dateString) return ''
    try {
        return new Date(dateString).toLocaleDateString('fr-FR', {
            timeZone: 'Europe/Paris',
            year: 'numeric'
        })
    } catch {
        return ''
    }
}
