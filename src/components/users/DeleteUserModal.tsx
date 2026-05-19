import { createModal } from '@codegouvfr/react-dsfr/Modal'
import type { User } from '@/interfaces/user'

interface DeleteUserModalProps {
    modal: ReturnType<typeof createModal>
    user: User | null
    onConfirm: () => void
    onCancel: () => void
}

export function DeleteUserModal({ modal, user, onConfirm, onCancel }: DeleteUserModalProps) {
    return (
        <modal.Component
            title="Supprimer l'utilisateur"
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
                Êtes-vous sûr de vouloir supprimer l'utilisateur <strong>{user?.user_email}</strong> ?
            </p>
            <p className="fr-text--sm fr-text--mention-grey">
                Cette action est irréversible et entrainera la perte de toutes les données et accès associés.
            </p>
        </modal.Component>
    )
}

