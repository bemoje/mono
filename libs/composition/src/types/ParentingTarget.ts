import type { Parenting } from '../Parenting'

export interface ParentingTarget<P extends object | null = object | null> {
  get parenting(): Parenting<P>
}
