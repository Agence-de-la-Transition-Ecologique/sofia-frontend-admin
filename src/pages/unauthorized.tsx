import { Alert } from '@codegouvfr/react-dsfr/Alert'

export function Unauthorized() {
    return (
        <div className="fr-container">
            <Alert
                severity="error"
                title="Accès non autorisé"
                description="Vous n'êtes pas autorisé à accéder à cette application. Veuillez contacter votre administrateur si vous pensez qu'il s'agit d'une erreur."
            />
        </div>
    )
}

