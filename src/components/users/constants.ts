// Centralized role color mapping
export const ROLE_COLORS: Record<string, string> = {
    // Role names (from API)
    'PRODUCT_OWNER': 'var(--green-bourgeon-950-100)',
    'CORPUS_MANAGER': 'var(--green-emeraude-950-100)',
    'ADMIN': 'var(--red-marianne-975-75-active)',
    'Admin': 'var(--red-marianne-975-75-active)',
    // Filter labels
    'Product Owner': 'var(--green-bourgeon-950-100)',
    'Corpus Manager': 'var(--green-emeraude-950-100)',
    'Administrateur': 'var(--red-marianne-975-75-active)'
}

export const DEFAULT_ROLE_COLOR = 'var(--green-tilleul-verveine-975-75-hover)'

export const ROLE_LABELS: Record<string, string> = {
    'PRODUCT_OWNER': 'PO',
    'CORPUS_MANAGER': 'Corpus Manager',
    'Admin': 'Admin'
}

export const ROLE_FILTER_LABELS: Record<string, string> = {
    'Product Owner': 'PO',
    'Corpus Manager': 'Corpus Manager',
    'Administrateur': 'Admin'
}

export const ROLE_FILTER_OPTIONS = ['Tous', 'Product Owner', 'Corpus Manager', 'Administrateur']

export type SortColumn = 'email' | 'type_ajout' | 'impact_co2' | 'created_at' | 'last_activity'
export type SortDirection = 'asc' | 'desc' | null

