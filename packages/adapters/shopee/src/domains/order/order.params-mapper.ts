import { ValidationError, type ListOrdersParams } from '@mixos-go/opensellpy-core'
import { toShopeeOrderStatus } from './order.status-map.js'

/** Default jendela waktu: 15 hari ke belakang (maksimum yang didukung Shopee). */
const MAX_LOOKBACK_SECONDS = 15 * 24 * 60 * 60

/**
 * Map ListOrdersParams → query params get_order_list.
 *
 * Halaman lanjutan memakai `params.cursor`.
 */
export function toShopeeListOrdersParams(params: ListOrdersParams): Record<string, unknown> {
  const now = Math.floor(Date.now() / 1000)
  const cursor = params.cursor === undefined ? undefined : decodeOrderCursor(params.cursor)
  // updatedFrom/updatedTo memfilter waktu update; tanpa keduanya, waktu dibuat.
  const byUpdate =
    cursor?.byUpdate ?? (params.updatedFrom !== undefined || params.updatedTo !== undefined)
  const to = params.updatedTo ?? now
  const shopeeParams: Record<string, unknown> = {
    time_range_field: byUpdate ? 'update_time' : 'create_time',
    time_to: to,
    page_size: params.limit,
  }
  // Shopee mewajibkan window; default = 15 hari (maksimum yang didukung API).
  shopeeParams['time_from'] = params.updatedFrom ?? to - MAX_LOOKBACK_SECONDS
  if (params.status !== undefined) {
    const orderStatus = toShopeeOrderStatus(params.status)
    if (orderStatus !== undefined) shopeeParams['order_status'] = orderStatus
  }
  if (cursor !== undefined) {
    shopeeParams['time_from'] = cursor.from
    shopeeParams['time_to'] = cursor.to
    shopeeParams['cursor'] = cursor.token
  }
  return shopeeParams
}

export interface OrderCursor {
  byUpdate: boolean
  from: number
  to: number
  token: string
}

/** Cursor membawa jendela waktu supaya tidak bergeser antar halaman. */
export function encodeOrderCursor({ byUpdate, from, to, token }: OrderCursor): string {
  return `${byUpdate ? 'u' : 'c'}:${from}:${to}:${token}`
}

export function decodeOrderCursor(cursor: string): OrderCursor {
  const match = /^([cu]):(\d+):(\d+):(.+)$/.exec(cursor)
  if (match === null) {
    throw new ValidationError('Cursor order tidak valid', { platform: 'shopee' })
  }
  return {
    byUpdate: match[1] === 'u',
    from: Number(match[2]),
    to: Number(match[3]),
    token: match[4] as string,
  }
}
