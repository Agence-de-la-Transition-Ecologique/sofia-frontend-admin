export interface Organization {
  created_at: string
  is_active: boolean
  org_id: string
  organization_name: string
  updated_at: string
  user_count?: number
}

export interface OrganizationDetail {
  created_at: string
  is_active: boolean
  org_id: string
  organization_name: string
  updated_at: string
  corpus_count: number
  documents_count: number
  po_users: POUser[]
}

export interface POUser {
  user_id: string
  user_email: string
}
