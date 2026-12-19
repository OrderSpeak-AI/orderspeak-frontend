import type { UserRole } from '~/constants/roles'
import type { EntityId } from './api'

export type { UserRole }

export interface SessionUser {
  id: EntityId
  fullName: string
  email: string
  role: UserRole
}
