import type { Field } from 'payload'
import { toRegion } from '../lib/regions'

export const regionField: Field = {
  name: 'region',
  type: 'text',
  hooks: { beforeValidate: [({ value }) => (value === undefined ? value : toRegion(value))] },
  admin: { components: { Field: { path: '@/components/admin/canvas/Region#Region' } } },
}
