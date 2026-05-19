const ROLE_EMAIL_LABELS: Record<string, string> = {
  PRODUCT_OWNER: 'Product Owner',
  CORPUS_MANAGER: 'Corpus Manager',
  ADMIN: 'Administrateur',
  Admin: 'Administrateur',
}

const NOTIFIABLE_ROLES = new Set(['PRODUCT_OWNER', 'CORPUS_MANAGER', 'ADMIN', 'Admin'])

export function isNotifiableRole(role: string): boolean {
  return NOTIFIABLE_ROLES.has(role)
}

function getRoleEmailLabel(role: string): string {
  return ROLE_EMAIL_LABELS[role] || role
}

export function buildRoleAssignmentEmail(
  role: string,
  orgName: string,
): { subject: string; body: string } {
  const roleLabel = getRoleEmailLabel(role)
  const appUrl = window.location.origin

  const subject = `[SofIA] Vous avez été nommé ${roleLabel}`
  const body = `Bonjour,

Vous avez été désigné(e) ${roleLabel} pour l'organisation ${orgName} dans le module SofIA.

À ce titre, vous disposez désormais de droits étendus pour :
– accéder au module back office de SofIA
– administrer certains paramètres (ajout d'utilisateurs, accès à la liste des documents, des utilisateurs et des organisations) liés à l'usage de SofIA

Vous pouvez accéder au module via le lien suivant :
${appUrl}

En cas de question, vous pouvez contacter l'équipe SofIA à l'adresse suivante : contact@sofia-transition-ecologique.fr

Cordialement,
L'équipe SofIA`

  return { subject, body }
}

export function buildRoleRemovalEmail(
  role: string,
  orgName: string,
): { subject: string; body: string } {
  const roleLabel = getRoleEmailLabel(role)

  const subject = `[SofIA] Vous n'êtes plus ${roleLabel}`
  const body = `Bonjour,

Votre rôle de ${roleLabel} pour l'organisation ${orgName} dans le module SofIA a été retiré.

Vous n'avez désormais plus accès aux fonctionnalités de gestion associées à cette organisation.

Si vous pensez qu'il s'agit d'une erreur, vous pouvez contacter l'équipe SofIA à l'adresse suivante :
contact@sofia-transition-ecologique.fr

Cordialement,
L'équipe SofIA`

  return { subject, body }
}
