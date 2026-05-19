# Guide d'utilisation du Design System de l'État Français (DSFR)

Ce guide explique comment utiliser les couleurs, composants et polices du DSFR dans vos pages.

## Couleurs

### Utilisation via classes CSS DSFR

Le DSFR fournit des classes CSS prédéfinies pour les couleurs. Voici les principales :

#### Couleurs principales
- `fr-text-default` - Texte par défaut
- `fr-text-mention-grey` - Texte gris (mentions)
- `fr-text-action-high-blue-france` - Bleu France (actions importantes)
- `fr-text-action-high-pink-macaron` - Rose Macaron

#### Arrière-plans
- `fr-background-default--grey` - Fond gris par défaut
- `fr-background-action-high-blue-france` - Fond bleu France
- `fr-background-action-low-blue-france` - Fond bleu France clair
- `fr-background-alt--blue-france` - Fond alternatif bleu
- `fr-background-alt--grey` - Fond alternatif gris

#### Bordures
- `fr-border-default--grey` - Bordure grise par défaut
- `fr-border-action-high-blue-france` - Bordure bleue

#### Variables CSS (dans votre CSS/Tailwind)
Vous pouvez aussi utiliser les variables CSS du DSFR :
- `var(--text-default-grey)` - Couleur de texte
- `var(--background-default-grey)` - Couleur de fond
- `var(--blue-france-sun-113-625)` - Bleu France principal
- `var(--blue-france-975-75)` - Bleu France clair

### Utilisation dans Tailwind (configuré)

Les couleurs DSFR sont déjà configurées dans `tailwind.config.js` et peuvent être utilisées comme classes Tailwind :

```tsx
// Exemples d'utilisation
<div className="bg-dsfr-blue text-white">Fond bleu France</div>
<div className="bg-dsfr-blue-light">Fond bleu clair</div>
<p className="text-dsfr-text">Texte par défaut</p>
<p className="text-dsfr-text-mention">Texte mention</p>
<div className="bg-dsfr-bg-alt border-dsfr-border">Fond alternatif avec bordure</div>

// États et feedback
<span className="text-dsfr-success">Succès</span>
<span className="text-dsfr-error">Erreur</span>
<span className="text-dsfr-warning">Attention</span>
<span className="text-dsfr-info">Information</span>

// Polices
<h1 className="font-marianne">Titre avec Marianne</h1>
<p className="font-spectral">Texte avec Spectral</p>
```

Couleurs disponibles :
- `dsfr-blue`, `dsfr-blue-light`, `dsfr-blue-dark`
- `dsfr-text`, `dsfr-text-mention`
- `dsfr-bg`, `dsfr-bg-alt`
- `dsfr-border`
- `dsfr-success`, `dsfr-error`, `dsfr-warning`, `dsfr-info`

### Choix entre classes DSFR et Tailwind

**Classes DSFR natives** (`fr-background-alt--blue-france`) :
- Utilisent les couleurs officielles du DSFR
- Peuvent inclure des styles supplémentaires (padding, responsive, etc.)
- Respectent automatiquement le thème clair/sombre
- Recommandées pour rester fidèle au design system

**Classes Tailwind** (`bg-dsfr-bg-alt`) :
- Plus flexibles et composables avec Tailwind
- Juste la couleur, sans styles supplémentaires
- À utiliser quand vous voulez contrôler précisément le style

**Exemple de différence** :
```tsx
// Classe DSFR (gris alternatif)
<div className="fr-background-alt--grey">Contenu</div>

// Tailwind équivalent (gris alternatif)
<div className="bg-dsfr-bg-alt">Contenu</div>

// Classe DSFR (bleu alternatif) - PAS d'équivalent Tailwind direct
<div className="fr-background-alt--blue-france">Contenu</div>
```

En général, **préférez les classes DSFR** pour la cohérence, et utilisez Tailwind quand vous avez besoin de plus de contrôle.

## Composants React DSFR

Importez les composants depuis `@codegouvfr/react-dsfr` :

### Composants de base

```tsx
import { Button } from '@codegouvfr/react-dsfr/Button'
import { Input } from '@codegouvfr/react-dsfr/Input'
import { Select } from '@codegouvfr/react-dsfr/Select'
import { Checkbox } from '@codegouvfr/react-dsfr/Checkbox'
import { RadioButtons } from '@codegouvfr/react-dsfr/RadioButtons'
import { Alert } from '@codegouvfr/react-dsfr/Alert'
import { Badge } from '@codegouvfr/react-dsfr/Badge'
import { Tag } from '@codegouvfr/react-dsfr/Tag'
import { Card } from '@codegouvfr/react-dsfr/Card'
import { Tile } from '@codegouvfr/react-dsfr/Tile'
import { Table } from '@codegouvfr/react-dsfr/Table'
import { Accordion } from '@codegouvfr/react-dsfr/Accordion'
import { Tabs } from '@codegouvfr/react-dsfr/Tabs'
```

### Exemples d'utilisation

#### Bouton
```tsx
import { Button } from '@codegouvfr/react-dsfr/Button'

<Button>Bouton primaire</Button>
<Button priority="secondary">Bouton secondaire</Button>
<Button priority="tertiary">Bouton tertiaire</Button>
<Button iconId="fr-icon-add-line">Bouton avec icône</Button>
```

#### Alert
```tsx
import { Alert } from '@codegouvfr/react-dsfr/Alert'

<Alert severity="success" title="Succès" description="Opération réussie" />
<Alert severity="error" title="Erreur" description="Une erreur est survenue" />
<Alert severity="info" title="Information" description="Information importante" />
<Alert severity="warning" title="Attention" description="Message d'avertissement" />
```

#### Card
```tsx
import { Card } from '@codegouvfr/react-dsfr/Card'

<Card
  title="Titre de la carte"
  desc="Description de la carte"
  imageUrl="/image.jpg"
  imageAlt="Image"
  footer={
    <Button>Action</Button>
  }
/>
```

#### Badge/Tag
```tsx
import { Badge } from '@codegouvfr/react-dsfr/Badge'

<Badge severity="success">Succès</Badge>
<Badge severity="error">Erreur</Badge>
<Badge severity="info">Info</Badge>
<Badge severity="warning">Attention</Badge>
```

## Typographie et Polices

### Classes DSFR pour la typographie

Le DSFR utilise la police **Marianne** pour les titres et **Spectral** pour le texte courant.

#### Titres
```tsx
<h1 className="fr-h1">Titre de niveau 1</h1>
<h2 className="fr-h2">Titre de niveau 2</h2>
<h3 className="fr-h3">Titre de niveau 3</h3>
<h4 className="fr-h4">Titre de niveau 4</h4>
<h5 className="fr-h5">Titre de niveau 5</h5>
<h6 className="fr-h6">Titre de niveau 6</h6>
```

#### Textes
```tsx
<p className="fr-text--lg">Grand texte</p>
<p className="fr-text--md">Texte moyen (défaut)</p>
<p className="fr-text--sm">Petit texte</p>
<p className="fr-text--xs">Très petit texte</p>
```

#### Styles de texte
```tsx
<p className="fr-text--bold">Texte en gras</p>
<p className="fr-text--italic">Texte en italique</p>
<p className="fr-text--lead">Texte d'introduction (lead)</p>
```

### Icônes DSFR

**Important** : Le CSS des icônes est déjà importé dans `src/index.css`. Si les icônes ne s'affichent pas, vérifiez que cette ligne est présente :

```css
@import "@codegouvfr/react-dsfr/dsfr/utility/icons/icons.min.css";
```

Ce fichier est généré automatiquement par `react-dsfr update-icons` (exécuté via les hooks `predev` et `prebuild`). Lorsque vous ajoutez une nouvelle icône, redémarrez votre serveur de développement pour que le CSS soit régénéré.

#### Utilisation avec les composants

```tsx
import { Button } from '@codegouvfr/react-dsfr/Button'

<Button iconId="fr-icon-add-line">Ajouter</Button>
<Button iconId="fr-icon-search-line">Rechercher</Button>
```

#### Utilisation avec fr.cx() (recommandé)

L'utilitaire `fr.cx()` offre une autocomplétion et une sécurité de type :

```tsx
import { fr } from '@codegouvfr/react-dsfr'

<span className={fr.cx("fr-icon-add-line")} aria-hidden="true"></span>
<i className={fr.cx("fr-icon-add-line")} />
```

#### Support Remixicon

Toutes les icônes Remixicon sont également supportées ! Utilisez le préfixe `ri-` :

```tsx
<Button iconId="ri-mail-download-line">Télécharger</Button>
<span className={fr.cx("ri-mail-download-line")} aria-hidden="true"></span>
```

**Ressources** :
- Liste complète des icônes DSFR : https://www.systeme-de-design.gouv.fr/elements-d-interface/fondamentaux-techniques/icones/
- Documentation react-dsfr icons : https://react-dsfr.codegouv.studio/icons
- Rechercher des icônes Remixicon : https://remixicon.com

## Structure et Layout

### Container
```tsx
<div className="fr-container">
  {/* Contenu centré avec max-width */}
</div>
```

### Grille
```tsx
<div className="fr-grid-row">
  <div className="fr-col-12 fr-col-md-6">
    {/* Colonne */}
  </div>
</div>
```

### Espacements
```tsx
<div className="fr-mt-2w"> {/* margin-top: 2rem */}
<div className="fr-mb-4w"> {/* margin-bottom: 4rem */}
<div className="fr-p-3w"> {/* padding: 3rem */}
```

## Bonnes pratiques

1. **Préférer les composants React DSFR** aux classes CSS personnalisées
2. **Utiliser les classes de typographie DSFR** (`fr-h1`, `fr-text--lg`, etc.)
3. **Respecter les espacements DSFR** (`fr-mt-2w`, `fr-p-3w`, etc.)
4. **Toujours inclure les attributs d'accessibilité** (`aria-label`, `aria-describedby`, etc.)
5. **Tester le mode sombre/clair** (déjà géré par `startReactDsfr`)

## Ressources

- Documentation officielle : https://www.systeme-de-design.gouv.fr/
- Composants React DSFR : https://react-dsfr.codegouv.fr/
- Code source : https://github.com/codegouvfr/react-dsfr

