export const CATEGORY_IDS = [
  'double-sided',
  'single-sided',
  'foam',
  'masking',
  'pvc',
  'pet',
  'protective-film',
  'specialty',
] as const

export type CategoryId = (typeof CATEGORY_IDS)[number]

export const ROLL_STATUSES = ['available', 'depleted', 'damaged'] as const
export type RollStatus = (typeof ROLL_STATUSES)[number]

export const TX_TYPES = ['receipt', 'cut', 'adjustment', 'damaged'] as const
export type TxType = (typeof TX_TYPES)[number]

export const STOCK_STATUSES = ['in-stock', 'low', 'out'] as const
export type StockStatus = (typeof STOCK_STATUSES)[number]

export const VENDOR_MARK_SHAPES = ['hex', 'circle', 'slash', 'diamond', 'stack', 'ring', 'chevron', 'square'] as const
export const VENDOR_MARK_STYLES = ['serif', 'wide', 'mono', 'condensed', 'italic'] as const

export function round2(n: number): number {
  return Math.round(n * 100) / 100
}
