export interface Domain {
  domain_id: string
  domain_name: string
  org_id: string
  is_active: boolean
  active_users_count: number
  last_activity?: string | null
  created_at: string
  updated_at: string
  environmental_impact?: {
    total_gwp?: string | number | null
  } | null
}

