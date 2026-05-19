type OrganizationLike = {
  org_id: string
  organization_name: string
  created_at?: string
}

const PRIORITY_ORDER = ['ADEME', 'CEREMA', 'MTE']

const normalizeOrganizationName = (name: string): string => {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase()
}

const getOrganizationRank = (organizationName: string): number => {
  const normalizedName = normalizeOrganizationName(organizationName)
  const index = PRIORITY_ORDER.indexOf(normalizedName)
  return index === -1 ? Number.MAX_SAFE_INTEGER : index
}

const getCreatedAtTimestamp = (createdAt?: string): number | null => {
  if (!createdAt) {
    return null
  }

  const timestamp = new Date(createdAt).getTime()
  return Number.isNaN(timestamp) ? null : timestamp
}

export const sortOrganizationsByDisplayOrder = <T extends OrganizationLike>(organizations: T[]): T[] => {
  return [...organizations].sort((a, b) => {
    const aRank = getOrganizationRank(a.organization_name)
    const bRank = getOrganizationRank(b.organization_name)

    if (aRank !== bRank) {
      return aRank - bRank
    }

    if (aRank === Number.MAX_SAFE_INTEGER && bRank === Number.MAX_SAFE_INTEGER) {
      const aCreatedAt = getCreatedAtTimestamp(a.created_at)
      const bCreatedAt = getCreatedAtTimestamp(b.created_at)

      if (aCreatedAt !== null && bCreatedAt !== null && aCreatedAt !== bCreatedAt) {
        return aCreatedAt - bCreatedAt
      }
    }

    // Keep current order when creation dates are unavailable or equal.
    return 0
  })
}

export const sortOrganizationsWithUserFirst = <T extends OrganizationLike>(
  organizations: T[],
  userOrgId?: string | null
): T[] => {
  const sorted = sortOrganizationsByDisplayOrder(organizations)

  if (!userOrgId) {
    return sorted
  }

  const userOrganization = sorted.find(org => org.org_id === userOrgId)
  if (!userOrganization) {
    return sorted
  }

  return [userOrganization, ...sorted.filter(org => org.org_id !== userOrgId)]
}
