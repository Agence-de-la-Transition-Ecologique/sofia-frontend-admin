import { Button } from '@codegouvfr/react-dsfr/Button'

interface PaginationProps {
    currentPage: number
    totalItems: number
    pageSize: number
    onPageChange: (page: number) => void
}

export function Pagination({ currentPage, totalItems, pageSize, onPageChange }: PaginationProps) {
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))

    const getPages = (): (number | string)[] => {
        if (totalPages <= 7) {
            return Array.from({ length: totalPages }, (_, i) => i + 1)
        }

        const delta = 2 // nombre de pages de chaque côté de la page courante
        const rangeStart = Math.max(2, currentPage - delta)
        const rangeEnd = Math.min(totalPages - 1, currentPage + delta)
        const result: (number | string)[] = [1]

        if (rangeStart > 2) result.push('...')
        for (let i = rangeStart; i <= rangeEnd; i++) result.push(i)
        if (rangeEnd < totalPages - 1) result.push('...')
        result.push(totalPages)

        return result
    }

    const pages = getPages()

    return (
        <div style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            marginTop: '1.5rem',
            flexWrap: 'wrap',
            gap: '1rem'
        }}>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                {/* First page button */}
                <Button
                    iconId="fr-icon-arrow-left-s-line"
                    priority="secondary"
                    size="small"
                    onClick={() => onPageChange(1)}
                    disabled={currentPage === 1 || totalItems === 0}
                    title="Première page"
                />

                {/* Previous button */}
                <Button
                    iconId="fr-icon-arrow-left-s-line"
                    priority="secondary"
                    size="small"
                    onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1 || totalItems === 0}
                >
                    Précédent
                </Button>

                {/* Page numbers */}
                {pages.map((page, index) => {
                    if (page === '...') {
                        return (
                            <span key={`ellipsis-${index}`} className="fr-text--sm" style={{ padding: '0 0.5rem' }}>
                                ...
                            </span>
                        )
                    }

                    const pageNum = page as number
                    const isCurrentPage = pageNum === currentPage

                    return (
                        <Button
                            key={pageNum}
                            priority={isCurrentPage ? 'primary' : 'secondary'}
                            size="small"
                            onClick={() => onPageChange(pageNum)}
                            disabled={totalItems === 0}
                            nativeButtonProps={{
                                style: {
                                    fontWeight: isCurrentPage ? 'bold' : 'normal'
                                }
                            }}
                        >
                            {pageNum}
                        </Button>
                    )
                })}

                {/* Next button */}
                <Button
                    iconId="fr-icon-arrow-right-s-line"
                    iconPosition="right"
                    priority="secondary"
                    size="small"
                    onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage >= totalPages || totalItems === 0}
                >
                    Suivant
                </Button>

                {/* Last page button */}
                <Button
                    iconId="fr-icon-arrow-right-s-line"
                    priority="secondary"
                    size="small"
                    onClick={() => onPageChange(totalPages)}
                    disabled={currentPage >= totalPages || totalItems === 0}
                    title="Dernière page"
                />
            </div>
        </div>
    )
}

