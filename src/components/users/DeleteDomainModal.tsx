import { createModal } from '@codegouvfr/react-dsfr/Modal'
import type { Domain } from '@/interfaces/domain'

interface DeleteDomainModalProps {
    modal: ReturnType<typeof createModal>
    domain: Domain | null
    onConfirm: () => void
    onCancel: () => void
}

export function DeleteDomainModal({ modal, domain, onConfirm, onCancel }: DeleteDomainModalProps) {
    return (
        <modal.Component
            title="Supprimer le nom de domaine"
            buttons={[
                {
                    children: 'Annuler',
                    priority: 'secondary',
                    onClick: onCancel
                },
                {
                    children: 'Supprimer',
                    priority: 'primary',
                    onClick: onConfirm
                }
            ]}
        >
            <p>
                Êtes-vous sûr de vouloir supprimer <strong>{domain?.domain_name}</strong> ?
            </p>
            <p className="fr-text--sm fr-text--mention-grey">
                Cette action est irréversible et entraînera la perte de toutes les données et accès associés, même si les utilisateurs ont été ajoutés individuellement.
            </p>
        </modal.Component>
    )
}

