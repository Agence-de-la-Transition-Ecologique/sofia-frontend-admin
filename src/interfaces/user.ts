import type { Organization } from './organization'

export interface User {
  created_at: string
  is_active: boolean
  last_login: string
  org_id: string
  organization: Organization
  updated_at: string
  user_email: string
  user_id: string
  username: string  
  roles: UserRole[]
  environmental_impact?: {
    total_gwp?: string | number | null
  } | null
  registration_method?: string | null
}

export interface UserRole {
  role_id: string
  role_name: UserRoleEnum
  org_id: string
  description: string
  created_at: string
  updated_at: string
}

export type UserRoleEnum = 'Admin' | 'USER' | 'CORPUS_MANAGER' | 'PRODUCT_OWNER'

export const UserRoleEnum = {
  ADMIN: 'ADMIN',
  USER: 'USER',
  CORPUS_MANAGER: 'CORPUS_MANAGER',
  PRODUCT_OWNER: 'PRODUCT_OWNER'
} as const