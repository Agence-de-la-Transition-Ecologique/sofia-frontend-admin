import { useState, useRef, useMemo, useImperativeHandle, forwardRef } from 'react'
import { Button } from '@codegouvfr/react-dsfr/Button'
import { createModal } from '@codegouvfr/react-dsfr/Modal'
import templateFile from '@/assets/Template - Ingestion Documents.xlsx?url'

interface BulkImportModalProps {
    corpusId: string
    onImportStart?: (file: File) => Promise<void>
}

export interface BulkImportModalRef {
    open: () => void
}

export const BulkImportModal = forwardRef<BulkImportModalRef, BulkImportModalProps>(
    ({ corpusId, onImportStart }, ref) => {
        const [uploadedFile, setUploadedFile] = useState<File | null>(null)
        const [isDragging, setIsDragging] = useState(false)
        const [uploadError, setUploadError] = useState<string | null>(null)
        const fileInputRef = useRef<HTMLInputElement>(null)
        const dropZoneRef = useRef<HTMLDivElement>(null)

        const importModal = useMemo(() => createModal({
            isOpenedByDefault: false,
            id: 'import-documents-modal'
        }), [])

        useImperativeHandle(ref, () => ({
            open: () => importModal.open()
        }))

        // File validation
        const isValidExcelFile = (file: File): boolean => {
            const validExtensions = ['.xlsx', '.xls', '.xlsm']
            const fileName = file.name.toLowerCase()
            return validExtensions.some(ext => fileName.endsWith(ext))
        }

        const handleFileSelect = (files: FileList | null) => {
            if (!files || files.length === 0) return

            // Only accept the first file (single file upload)
            const file = files[0]
            if (isValidExcelFile(file)) {
                setUploadedFile(file)
                setUploadError(null)
            } else {
                setUploadError('Format de fichier non supporté. Veuillez sélectionner un fichier .xlsx, .xls, ou .xlsm')
            }
        }

        const handleDragOver = (e: React.DragEvent) => {
            e.preventDefault()
            e.stopPropagation()
            setIsDragging(true)
        }

        const handleDragLeave = (e: React.DragEvent) => {
            e.preventDefault()
            e.stopPropagation()
            setIsDragging(false)
        }

        const handleDrop = (e: React.DragEvent) => {
            e.preventDefault()
            e.stopPropagation()
            setIsDragging(false)

            const files = e.dataTransfer.files
            handleFileSelect(files)
        }

        const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
            handleFileSelect(e.target.files)
        }

        const removeFile = () => {
            setUploadedFile(null)
            setUploadError(null)
        }

        const handleImportSubmit = async () => {
            if (!uploadedFile || !corpusId) return

            // Close modal immediately and start upload
            const fileToUpload = uploadedFile
            setUploadedFile(null)
            setUploadError(null)
            importModal.close()

            // Start upload process (handled by parent component)
            if (onImportStart) {
                try {
                    await onImportStart(fileToUpload)
                } catch (error) {
                    console.error('Failed to start import:', error)
                }
            }
        }

        const handleImportCancel = () => {
            setUploadedFile(null)
            setUploadError(null)
            importModal.close()
        }

        return (
            <importModal.Component
                size="large"
                title={
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', alignItems: 'center' }}>
                        <h3 className="fr-h3" style={{ marginBottom: '0' }}>Chargez vos documents
                        </h3>
                        <h3 className="fr-h3 gradient-title">
                            dans la base documentaire de SofIA
                        </h3>
                    </div>
                }
                buttons={[
                    {
                        children: 'Annuler',
                        priority: 'secondary',
                        onClick: handleImportCancel
                    },
                    {
                        children: 'Lancer l\'ingestion de vos documents',
                        onClick: handleImportSubmit,
                        disabled: !uploadedFile
                    }
                ]}
            >
                {!uploadedFile && (
                    <>
                        <div
                            ref={dropZoneRef}
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onDrop={handleDrop}
                            style={{
                                border: `2px dashed ${isDragging ? 'var(--blue-france-sun-113-625)' : 'var(--border-default-grey)'}`,
                                borderRadius: '8px',
                                padding: '1rem',
                                textAlign: 'center',
                                backgroundColor: isDragging ? 'var(--background-alt-blue-france)' : 'var(--background-default-grey)',
                                transition: 'all 0.2s ease',
                                cursor: 'pointer',
                                marginBottom: '1rem'
                            }}
                            onClick={() => fileInputRef.current?.click()}
                        >

                            <p className="fr-text--sm fr-text--mention-grey">
                                Importez des documents avec métadonnées
                            </p>
                            <span className="fr-icon fr-icon-upload-line" style={{ fontSize: '3rem', color: 'var(--blue-france-sun-113-625)', display: 'block', marginBottom: '1rem' }} aria-hidden="true" />
                            <p className="fr-text--sm" style={{ marginBottom: '0.5rem' }}>
                                Glissez-déposez un fichier Excel contenant vos documents et leurs métadonnées complètes
                            </p>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".xlsx,.xls,.xlsm"
                                onChange={handleFileInputChange}
                                style={{ display: 'none' }}
                            />
                        </div>
                        <p className="fr-text--xs">
                            Formats supportés : xlsx
                            <br />
                            Attention : Le traitement peut prendre plusieurs minutes ou heures selon le volume. En moyenne, 100 documents sont ingérés par heure.
                            <br />
                            Vous pouvez continuer à utiliser SofIA, fermer votre session ou éteindre votre ordinateur pendant l’ingestion.
                            <br />
                            Si votre ingestion est conséquente, il est recommandé de la lancer en fin de journée afin que le traitement s’effectue pendant la nuit.
                        </p>
                        <div style={{ display: 'flex', justifyContent: 'start', alignItems: 'baseline', gap: '0.5rem' }}>
                            <Button
                                onClick={() => fileInputRef.current?.click()}
                                priority="secondary"
                            >
                                Parcourir...
                            </Button>
                            <p className="fr-text--sm"> Aucun fichier sélectionné.</p>
                        </div>
                        <p className="fr-text--sm">
                            <a
                                href={templateFile}
                                download="Template - Ingestion Documents.xlsx"
                                style={{
                                    color: 'var(--blue-france-sun-113-625)',
                                    cursor: 'pointer'
                                }}
                            >
                                Téléchargez le template du fichier Excel
                            </a>
                        </p>
                    </>
                )}
                {uploadError && (
                    <span className="fr-text--xs" style={{ color: 'var(--error-425-625)', display: 'block' }}>
                        Erreur :{uploadError}
                    </span>
                )}

                {uploadedFile && (
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'center' }}>
                            <p className="fr-text--sm"> Ingestion de vos documents</p>
                        </div>
                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '0.75rem',
                                backgroundColor: 'var(--blue-ecume-975-75-hover)',
                                borderRadius: '4px',
                                border: '1px dashed var(--border-action-high-blue-france)',
                                marginBottom: '1rem'
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1, minWidth: 0 }}>
                                <span className="fr-icon fr-icon-file-line" aria-hidden="true" style={{ color: 'var(--green-tilleul-verveine-975)', flexShrink: 0 }} />
                                <span
                                    style={{
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                        flex: 1
                                    }}
                                    title={uploadedFile.name}
                                >
                                    <strong>{uploadedFile.name}</strong>
                                </span>
                                <span>
                                    {(uploadedFile.size / 1024 / 1024).toFixed(2)} MB
                                </span>
                            </div>
                            <Button
                                iconId="fr-icon-close-line"
                                priority="tertiary no outline"
                                title="Supprimer"
                                onClick={(e) => {
                                    e.stopPropagation()
                                    removeFile()
                                }}
                                nativeButtonProps={{
                                    style: { padding: '0.25rem' }
                                }}
                            />
                        </div>
                    </div>
                )}

            </importModal.Component>
        )
    }
)

BulkImportModal.displayName = 'BulkImportModal'
