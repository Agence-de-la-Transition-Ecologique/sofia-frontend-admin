import { Input } from '@codegouvfr/react-dsfr/Input'
import { createModal } from '@codegouvfr/react-dsfr/Modal'

interface DomainModalProps {
    modal: ReturnType<typeof createModal>
    domainName: string
    onDomainNameChange: (value: string) => void
    onSubmit: () => void
    onCancel: () => void
}

export function DomainModal({
    modal,
    domainName,
    onDomainNameChange,
    onSubmit,
    onCancel
}: DomainModalProps) {
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        onSubmit()
    }

    return (
        <modal.Component
            title={
                <>
                    Ajouter un nom de domaine
                    <p className="fr-text--xs fr-text--mention-grey fr-mt-1w fr-mb-0">
                        Ajouter un nom de domaine pour autoriser les utilisateurs associés.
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
                    disabled: !domainName.trim()
                }
            ]}
        >
            <form onSubmit={handleSubmit}>
                <div className="fr-mb-3w">
                    <Input
                        label=""
                        nativeInputProps={{
                            type: 'text',
                            value: domainName,
                            onChange: (e) => onDomainNameChange(e.target.value),
                            placeholder: 'exemple.gouv.fr ou @exemple.gouv.fr',
                            required: true
                        }}
                    />
                </div>
            </form>
        </modal.Component>
    )
}

