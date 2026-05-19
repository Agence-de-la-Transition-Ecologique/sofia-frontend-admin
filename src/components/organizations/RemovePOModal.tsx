import { createModal } from '@codegouvfr/react-dsfr/Modal'

interface RemovePOModalProps {
    modal: ReturnType<typeof createModal>
    userEmail: string
    organizationName: string
    onConfirm: () => void
    onCancel: () => void
}

export function RemovePOModal({ modal, userEmail, organizationName, onConfirm, onCancel }: RemovePOModalProps) {
    return (
        <modal.Component
            title="Retirer le Product Owner"
            buttons={[
                {
                    children: 'Annuler',
                    priority: 'secondary',
                    onClick: onCancel
                },
                {
                    children: 'Confirmer',
                    priority: 'primary',
                    onClick: onConfirm
                }
            ]}
        >
            <p>
                Êtes-vous sûr de vouloir supprimer <strong>{userEmail}</strong> de la liste des Product Owners de l’organisation <strong>{organizationName}</strong> ?
            </p>
            <p className="fr-text--sm fr-text--mention-grey">
                Cette action retirera ses droits d’accès au module pour cette organisation.
            </p>
        </modal.Component>
    )
}

