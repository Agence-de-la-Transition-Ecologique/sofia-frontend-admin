import { Button } from '@codegouvfr/react-dsfr/Button'
import { Input } from '@codegouvfr/react-dsfr/Input'
import { Tag } from '@codegouvfr/react-dsfr/Tag'
import { Checkbox } from '@codegouvfr/react-dsfr/Checkbox'
import { createModal } from '@codegouvfr/react-dsfr/Modal'
import type { User } from '@/interfaces/user'

interface UserModalProps {
    modal: ReturnType<typeof createModal>
    editingUser: User | null
    userEmail: string
    emailInput: string
    emailsToAdd: string[]
    userRoles: Record<string, string[]>
    editingUserRoles: string[]
    onEmailInputChange: (value: string) => void
    onEmailInputKeyPress: (e: React.KeyboardEvent<HTMLInputElement>) => void
    onAddEmail: () => void
    onRemoveEmail: (email: string) => void
    onRoleToggle: (email: string, role: string) => void
    onEditingUserRoleToggle: (role: string) => void
    onSubmit: () => void
    onCancel: () => void
}

export function UserModal({
    modal,
    editingUser,
    userEmail,
    emailInput,
    emailsToAdd,
    userRoles,
    editingUserRoles,
    onEmailInputChange,
    onEmailInputKeyPress,
    onAddEmail,
    onRemoveEmail,
    onRoleToggle,
    onEditingUserRoleToggle,
    onSubmit,
    onCancel
}: UserModalProps) {
    return (
        <modal.Component
            title={
                <>
                    {editingUser ? "Editer les permissions utilisateur" : "Ajouter un nouvel utilisateur dans SofIA"}
                    <p className="fr-text--xs fr-text--mention-grey fr-mt-1w fr-mb-0">
                        Donner l'accès a l'agent conversationnel SofIA ou ajouter des roles.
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
                    children: editingUser ? 'Valider' : 'Confirmer',
                    onClick: onSubmit,
                    disabled: editingUser
                        ? false
                        : emailsToAdd.length === 0
                }
            ]}
        >
            <form onSubmit={(e) => { e.preventDefault(); editingUser ? onSubmit() : onAddEmail(); }}>
                {editingUser ? (
                    <>
                        <div className="fr-mb-1w">
                            <div style={{
                                display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '0.5rem', padding: '1rem', backgroundColor: 'white',
                                borderRadius: '4px',
                                border: '1px solid var(--border-default-grey)'
                            }}>
                                <Checkbox
                                    options={[
                                        {
                                            label: 'CM',
                                            nativeInputProps: {
                                                checked: editingUserRoles.includes('CORPUS_MANAGER'),
                                                onChange: () => onEditingUserRoleToggle('CORPUS_MANAGER')
                                            }
                                        }
                                    ]}
                                />
                                <Checkbox
                                    options={[
                                        {
                                            label: 'PO',
                                            nativeInputProps: {
                                                checked: editingUserRoles.includes('PRODUCT_OWNER'),
                                                onChange: () => onEditingUserRoleToggle('PRODUCT_OWNER')
                                            }
                                        }
                                    ]}
                                />
                                {(editingUserRoles.includes('ADMIN') || editingUserRoles.includes('Admin')) && (
                                    <Checkbox
                                        options={[
                                            {
                                                label: 'Admin',
                                                nativeInputProps: {
                                                    checked: true,
                                                    disabled: true
                                                }
                                            }
                                        ]}
                                    />
                                )}
                            </div>
                            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center', color: 'var(--info-425-625)' }}>
                                <span className="fr-icon-info-fill fr-mt-1w" aria-hidden="true"></span>
                                <p className="fr-text--xs fr-text--mention-grey fr-mt-1w fr-mb-0">
                                    Si aucun rôle n'est sélectionné, l'utilisateur aura un rôle utilisateur par défaut uniquement.
                                </p>
                            </div>
                        </div>
                        <div>
                            <Tag>{userEmail}</Tag>
                        </div>
                    </>
                ) : (
                    <>
                        <div className="fr-mb-3w">
                            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end' }}>
                                <div style={{ flex: 1 }}>
                                    <Input
                                        label="Adresse email"
                                        nativeInputProps={{
                                            type: 'email',
                                            value: emailInput,
                                            onChange: (e) => onEmailInputChange(e.target.value),
                                            onKeyPress: onEmailInputKeyPress,
                                            placeholder: 'exemple@email.com'
                                        }}
                                    />
                                </div>
                                <Button
                                    iconId="fr-icon-add-line"
                                    onClick={(e) => {
                                        e.preventDefault()
                                        onAddEmail()
                                    }}
                                    disabled={!emailInput.trim()}
                                >
                                    Ajouter
                                </Button>
                            </div>
                        </div>

                        {emailsToAdd.length > 0 && (
                            <div className="fr-mb-3w">
                                <label className="fr-label">
                                    Utilisateurs à ajouter ({emailsToAdd.length})
                                </label>
                                <div
                                    style={{
                                        borderRadius: '4px',
                                        maxHeight: '200px',
                                        overflowY: 'auto',
                                    }}
                                >
                                    {emailsToAdd.map((email, index) => {
                                        const emailRoles = userRoles[email] || []
                                        const isPO = emailRoles.includes('PRODUCT_OWNER')
                                        const isCM = emailRoles.includes('CORPUS_MANAGER')
                                        return (
                                            <div
                                                key={index}
                                                style={{
                                                    padding: '1rem',
                                                    marginBottom: index < emailsToAdd.length - 1 ? '0.5rem' : 0,
                                                    backgroundColor: 'white',
                                                    borderRadius: '4px',
                                                    border: '1px solid var(--border-default-grey)'
                                                }}
                                            >
                                                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                                                    <Checkbox
                                                        options={[
                                                            {
                                                                label: 'CM',
                                                                nativeInputProps: {
                                                                    checked: isCM,
                                                                    onChange: () => onRoleToggle(email, 'CORPUS_MANAGER')
                                                                }
                                                            }
                                                        ]}
                                                    />
                                                    <Checkbox
                                                        options={[
                                                            {
                                                                label: 'PO',
                                                                nativeInputProps: {
                                                                    checked: isPO,
                                                                    onChange: () => onRoleToggle(email, 'PRODUCT_OWNER')
                                                                }
                                                            }
                                                        ]}
                                                    />
                                                </div>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', paddingTop: '0.75rem', }}>
                                                    <Tag>{email}</Tag>
                                                    <Button
                                                        iconId="fr-icon-delete-line"
                                                        priority="tertiary no outline"
                                                        size="small"
                                                        onClick={() => onRemoveEmail(email)}
                                                        title="Retirer"
                                                    />
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center', color: 'var(--info-425-625)' }}>
                                    <span className="fr-icon-info-fill fr-mt-1w" aria-hidden="true"></span>
                                    <p className="fr-text--xs fr-text--mention-grey fr-mt-1w fr-mb-0">
                                        Si aucun rôle n'est sélectionné, l'utilisateur aura un rôle utilisateur par défaut uniquement.
                                    </p>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </form>
        </modal.Component>
    )
}

