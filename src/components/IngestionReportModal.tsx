import { useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { createModal } from '@codegouvfr/react-dsfr/Modal'
import Badge from '@codegouvfr/react-dsfr/Badge'

interface IngestionReportModalProps {
    isOpen: boolean
    onClose: () => void
    successCount: number
    errorCount: number
    warningCount: number
    totalDocuments: number
    ingestionId?: string
}

export function IngestionReportModal({
    isOpen,
    onClose,
    successCount,
    errorCount,
    warningCount,
    totalDocuments,
    ingestionId
}: IngestionReportModalProps) {
    const navigate = useNavigate()
    const reportModal = useMemo(() => createModal({
        isOpenedByDefault: false,
        id: 'ingestion-report-modal'
    }), [])

    // Open/close modal based on isOpen prop
    useEffect(() => {
        if (isOpen) {
            // Use requestAnimationFrame to ensure DOM is ready
            const frameId = requestAnimationFrame(() => {
                // Use another frame to ensure DSFR is initialized
                requestAnimationFrame(() => {
                    try {
                        reportModal.open()
                    } catch (error) {
                        console.error('Failed to open modal:', error)
                    }
                })
            })
            return () => cancelAnimationFrame(frameId)
        } else {
            try {
                reportModal.close()
            } catch (error) {
                console.error('Failed to close modal:', error)
            }
        }
    }, [isOpen, reportModal])

    const handleClose = () => {
        reportModal.close()
        onClose()
    }

    const handleVerifyNow = () => {
        if (ingestionId) {
            reportModal.close()
            onClose()
            navigate(`/ingestions/${ingestionId}`)
        }
    }

    return (
        <reportModal.Component
            title={
                <div style={{ display: 'flex', flexDirection: 'row', gap: '0.5rem', alignItems: 'center' }}>
                    <h3 className="fr-h3">Rapport </h3>
                    <h3 className="fr-h3 gradient-title">d'ingestion documentaire</h3>
                </div>
            }
            buttons={[
                {
                    children: 'Voir plus tard',
                    priority: 'secondary',
                    onClick: handleClose
                },
                ...(ingestionId ? [{
                    children: 'Vérifier maintenant',
                    onClick: handleVerifyNow
                }] : [])
            ]}
        >
            <div>
                <p className="fr-text--lg fr-mb-3w">
                    <strong>L'ingestion est terminée !</strong>
                </p>
                <div className="fr-text--md fr-mb-3w">
                    Vous trouverez ci-dessous le rapport associé.
                </div>

                <div className="fr-mt-4w">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            padding: '0.75rem 0',
                            borderBottom: '1px solid var(--border-default-grey)',
                            borderTop: '1px solid var(--border-default-grey)'
                        }}>
                            <div style={{ flex: '0 0 50%', paddingRight: '1rem' }}>
                                <Badge severity="success" small> Succès du téléchargement </Badge>
                            </div>
                            <div style={{ flex: '0 0 50%' }}>
                                {successCount} document{successCount > 1 ? 's ont' : ' a'} été téléchargé{successCount > 1 ? 's' : ''} avec succès
                            </div>
                        </div>
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            padding: '0.75rem 0',
                            borderBottom: '1px solid var(--border-default-grey)'
                        }}>
                            <div style={{ flex: '0 0 50%', paddingRight: '1rem' }}>
                                <Badge severity="warning" small> À vérifier </Badge>
                            </div>
                            <div style={{ flex: '0 0 50%' }}>
                                {warningCount} document{warningCount > 1 ? 's sont' : ' est'} en cours de vérification
                            </div>
                        </div>
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            padding: '0.75rem 0',
                            borderBottom: '1px solid var(--border-default-grey)'
                        }}>
                            <div style={{ flex: '0 0 50%', paddingRight: '1rem' }}>
                                <Badge severity="error" small> Rapport d'erreur </Badge>
                            </div>
                            <div style={{ flex: '0 0 50%' }}>
                                {errorCount} document{errorCount > 1 ? 's n\'ont' : ' n\'a'} pas pu être importé{errorCount > 1 ? 's' : ''}
                            </div>
                        </div>
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            padding: '0.75rem 0'
                        }}>
                            <div style={{ flex: '0 0 50%', paddingRight: '1rem' }}>
                                <span className="fr-text--md">Total de documents traités</span>
                            </div>
                            <div style={{ flex: '0 0 50%' }}>
                                {totalDocuments} documents traités
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </reportModal.Component>
    )
}

