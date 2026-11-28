import { createMethods } from './createMethods'
import { tenants } from 'apps/office/common/schema'

const methods = createMethods('tenants', tenants)

export const tenantsRepo = {
  ...methods,
}
