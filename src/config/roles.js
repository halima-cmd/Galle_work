// Rôles (identiques au back) : page d'accueil et libellés selon le rôle.

/** Page où arrive l'utilisateur après connexion. */
export const homeFor = role =>
  role === 'ROLE_ADMIN' ? '/admin' : role === 'ROLE_PROFESSEUR' ? '/professeur' : '/apprenant'

/** Lien du menu vers l'espace de l'utilisateur. */
export const spaceLabel = role =>
  role === 'ROLE_ADMIN' ? 'Back-office' : role === 'ROLE_PROFESSEUR' ? 'Espace professeur' : 'Mon espace'

export const roleBadge = role =>
  role === 'ROLE_ADMIN'
    ? { label: 'Administrateur', cls: 'bg-red-100 text-red-600' }
    : role === 'ROLE_PROFESSEUR'
      ? { label: 'Professeur', cls: 'bg-amber-100 text-amber-700' }
      : { label: 'Apprenant', cls: 'bg-blue-100 text-blue-600' }
