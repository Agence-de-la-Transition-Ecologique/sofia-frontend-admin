import { useState } from 'react'
import { Input } from '@codegouvfr/react-dsfr/Input'
import { Button } from '@codegouvfr/react-dsfr/Button'
import { createModal } from '@codegouvfr/react-dsfr/Modal'

interface OrganizationModalProps {
    modal: ReturnType<typeof createModal>
    organizationName: string
    onOrganizationNameChange: (value: string) => void
    productOwners: string[]
    onProductOwnersChange: (emails: string[]) => void
    onSubmit: () => void
    onCancel: () => void
}

export function OrganizationModal({
    modal,
    organizationName,
    onOrganizationNameChange,
    productOwners,
    onProductOwnersChange,
    onSubmit,
    onCancel
}: OrganizationModalProps) {
    const [poEmailInput, setPoEmailInput] = useState('')

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        onSubmit()
    }

    const handleAddPOEmail = () => {
        const trimmedEmail = poEmailInput.trim().toLowerCase()
        if (!trimmedEmail) {
            return
        }

        // Basic email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailRegex.test(trimmedEmail)) {
            return
        }

        // Check if email already in list
        if (productOwners.includes(trimmedEmail)) {
            setPoEmailInput('')
            return
        }

        onProductOwnersChange([...productOwners, trimmedEmail])
        setPoEmailInput('')
    }

    const handleRemovePOEmail = (emailToRemove: string) => {
        onProductOwnersChange(productOwners.filter(email => email !== emailToRemove))
    }

    const handlePOEmailKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault()
            handleAddPOEmail()
        }
    }

    return (
        <modal.Component
            title={
                <>
                    Ajouter une nouvelle organisation
                    <p className="fr-text--xs fr-text--mention-grey fr-mt-1w fr-mb-0">
                        Nouvelle organisation gestionnaire de la base documentaire de SofIA.
                    </p>
                </>
            }
            buttons={[
                {
                    children: 'Annuler',
                    priority: 'secondary',
                    onClick: onCancel
                },
                {
                    children: 'Confirmer',
                    onClick: onSubmit,
                    disabled: !organizationName.trim() || productOwners.length === 0
                }
            ]}
        >
            <form onSubmit={handleSubmit}>
                <div className="fr-mb-3w">
                    <Input
                        label="Nom de l'organisation"
                        nativeInputProps={{
                            type: 'text',
                            value: organizationName,
                            onChange: (e) => onOrganizationNameChange(e.target.value),
                            placeholder: 'Nom de l\'organisation',
                            required: true
                        }}
                    />
                </div>
                <div className="fr-mb-3w">
                    <Input
                        label="Définir les Product Owners"
                        hintText="Au moins un Product Owner est requis"
                        nativeInputProps={{
                            type: 'email',
                            value: poEmailInput,
                            onChange: (e) => setPoEmailInput(e.target.value),
                            onKeyDown: handlePOEmailKeyPress,
                            placeholder: 'email@exemple.fr',
                            required: true
                        }}
                    />
                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                        <Button
                            iconId="fr-icon-add-line"
                            priority="secondary"
                            size="small"
                            onClick={(e) => {
                                e.preventDefault()
                                handleAddPOEmail()
                            }}
                            disabled={!poEmailInput.trim()}
                        >
                            Ajouter
                        </Button>
                    </div>
                    {productOwners.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '1rem' }}>
                            {productOwners.map((email) => (
                                <div
                                    key={email}
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.5rem',
                                        backgroundColor: 'var(--grey-975-75-hover)',
                                        color: 'var(--grey-113-625)',
                                        padding: '0.125rem 0.5rem',
                                        borderRadius: '0.75rem',
                                        fontSize: '0.75rem',
                                        lineHeight: '1.25rem'
                                    }}
                                >
                                    <span>{email}</span>
                                    <button
                                        onClick={() => handleRemovePOEmail(email)}
                                        style={{
                                            background: 'none',
                                            border: 'none',
                                            padding: 0,
                                            margin: 0,
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            color: 'inherit',
                                            lineHeight: 1,
                                            opacity: 0.8
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.opacity = '1'
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.opacity = '0.8'
                                        }}
                                        title="Retirer"
                                        aria-label="Retirer"
                                    >
                                        <i className="fr-icon-close-line" aria-hidden="true" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </form>
        </modal.Component>
    )
}

