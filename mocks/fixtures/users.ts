import { ROLES } from '~/constants/roles'
import type { SessionUser } from '~/types/user'

export const MOCK_USERS: SessionUser[] = [
  { id: 'usr_clerk_01', fullName: 'Bilal Ahmed', email: 'bilal@orderspeak.demo', role: ROLES.OrderClerk },
  { id: 'usr_inv_01', fullName: 'Sana Iqbal', email: 'sana@orderspeak.demo', role: ROLES.InventoryManager },
]
