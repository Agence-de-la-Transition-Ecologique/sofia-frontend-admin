import { useState } from 'react'
import { Input } from '@codegouvfr/react-dsfr/Input'
import { Checkbox } from '@codegouvfr/react-dsfr/Checkbox'
import { createModal } from '@codegouvfr/react-dsfr/Modal'

interface AddPermissionModalProps {
    modal: ReturnType<typeof createModal>
    onSubmit: (email: string, roles: string[]) => Promise<void>
    onCancel: () => void
}

export function AddPermissionModal({ modal, onSubmit, onCancel }: AddPermissionModalProps) {
    const [email, setEmail] = useState('')
    const [selectedRoles, setSelectedRoles] = useState<string[]>([])
    const [submitting, setSubmitting] = useState(false)

    const handleRoleToggle = (role: string) => {
        setSelectedRoles(prev =>
            prev.includes(role)
                ? prev.filter(r => r !== role)
                : [...prev, role]
        )
    }

    const handleSubmit = async () => {
        setSubmitting(true)
        try {
            await onSubmit(email, selectedRoles)
            // Reset form on success
            setEmail('')
            setSelectedRoles([])
        } finally {
            setSubmitting(false)
        }
    }

    const handleCancel = () => {
        setEmail('')
        setSelectedRoles([])
        onCancel()
    }

    const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    const hasRoles = selectedRoles.length > 0

    return (
        <modal.Component
            title={
                <>
                    Ajouter une permission d'accès
                    <p className="fr-text--xs fr-text--mention-grey fr-mt-1w fr-mb-0">
                        Attribuer des droits (CM ou PO) à un utilisateur.
                        Si l'utilisateur n'existe pas, il sera créé automatiquement dans cette organisation.
                    </p>
                </>
            }
            buttons={[
                {
                    children: 'Annuler',
                    priority: 'secondary',
                    onClick: handleCancel
                },
                {
                    children: submitting ? 'En cours...' : 'Confirmer',
                    onClick: handleSubmit,
                    disabled: !isEmailValid || !hasRoles || submitting
                }
            ]}
        >
            <form onSubmit={(e) => { e.preventDefault(); if (isEmailValid && hasRoles && !submitting) handleSubmit(); }}>
                <div className="fr-mb-3w">
                    <Input
                        label="Adresse email de l'utilisateur"
                        nativeInputProps={{
                            type: 'email',
                            value: email,
                            onChange: (e) => setEmail(e.target.value),
                            placeholder: 'exemple@email.com'
                        }}
                    />
                </div>

                <div className="fr-mb-1w">
                    <label className="fr-label fr-mb-1w">Rôles à attribuer</label>
                    <div style={{
                        display: 'flex',
                        gap: '1rem',
                        flexWrap: 'wrap',
                        padding: '1rem',
                        backgroundColor: 'white',
                        borderRadius: '4px',
                        border: '1px solid var(--border-default-grey)'
                    }}>
                        <Checkbox
                            options={[
                                {
                                    label: 'CM (Corpus Manager)',
                                    nativeInputProps: {
                                        checked: selectedRoles.includes('CORPUS_MANAGER'),
                                        onChange: () => handleRoleToggle('CORPUS_MANAGER')
                                    }
                                }
                            ]}
                        />
                        <Checkbox
                            options={[
                                {
                                    label: 'PO (Product Owner)',
                                    nativeInputProps: {
                                        checked: selectedRoles.includes('PRODUCT_OWNER'),
                                        onChange: () => handleRoleToggle('PRODUCT_OWNER')
                                    }
                                }
                            ]}
                        />
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center', color: 'var(--info-425-625)' }}>
                        <span className="fr-icon-info-fill fr-mt-1w" aria-hidden="true"></span>
                        <p className="fr-text--xs fr-text--mention-grey fr-mt-1w fr-mb-0">
                            Sélectionnez au moins un rôle à attribuer à l'utilisateur.
                        </p>
                    </div>
                </div>
            </form>
        </modal.Component>
    )
}

