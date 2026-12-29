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
  const shopeeParams: Record<string, unknown> = {
    time_range_field: 'create_time',
    time_to: params.updatedTo ?? now,
    page_size: params.limit,
  }
  // Shopee mewajibkan window; default = 15 hari (maksimum yang didukung API).
  shopeeParams['time_from'] = params.updatedFrom ?? now - MAX_LOOKBACK_SECONDS
  if (params.status !== undefined) {
    const orderStatus = toShopeeOrderStatus(params.status)
    if (orderStatus !== undefined) shopeeParams['order_status'] = orderStatus
  }
  if (params.cursor !== undefined) {
    const cursor = decodeOrderCursor(params.cursor)
    shopeeParams['time_from'] = cursor.from
    shopeeParams['time_to'] = cursor.to
    shopeeParams['cursor'] = cursor.token
  }
  return shopeeParams
}

export interface OrderCursor {
  from: number
  to: number
  token: string
}

/** Cursor membawa jendela waktu supaya tidak bergeser antar halaman. */
export function encodeOrderCursor({ from, to, token }: OrderCursor): string {
  return `${from}:${to}:${token}`
}

export function decodeOrderCursor(cursor: string): OrderCursor {
  const match = /^(\d+):(\d+):(.+)$/.exec(cursor)
  if (match === null) {
    throw new ValidationError('Cursor order tidak valid', { platform: 'shopee' })
  }
  return { from: Number(match[1]), to: Number(match[2]), token: match[3] as string }
}
