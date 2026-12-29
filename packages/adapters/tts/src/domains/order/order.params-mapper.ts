import { ValidationError, type ListOrdersParams } from '@mixos-go/opensellpy-core'
import { toTiktokOrderStatus } from './order.status-map.js'

const DEFAULT_LOOKBACK_SECONDS = 15 * 24 * 60 * 60

/**
 * Map ListOrdersParams → params callRaw order search TikTok.
 * `page_size` selalu dikirim; window `create_time` default 15 hari, bisa
 * di-override via `updatedFrom`/`updatedTo`; `order_status` di-omit saat tidak
 * dispesifikasi / tidak didukung. Halaman lanjutan memakai
 * `params.cursor`.
 */
export function toTiktokSearchOrdersParams(params: ListOrdersParams): Record<string, unknown> {
  const now = Math.floor(Date.now() / 1000)
  const out: Record<string, unknown> = {
    page_size: params.limit,
    create_time_ge: params.updatedFrom ?? now - DEFAULT_LOOKBACK_SECONDS,
    create_time_lt: params.updatedTo ?? now,
  }
  if (params.status !== undefined) {
    const status = toTiktokOrderStatus(params.status)
    if (status !== undefined) out['order_status'] = status
  }
  if (params.cursor !== undefined) {
    const cursor = decodeOrderCursor(params.cursor)
    out['create_time_ge'] = cursor.from
    out['create_time_lt'] = cursor.to
    out['page_token'] = cursor.token
  }
  return out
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
    throw new ValidationError('Cursor order tidak valid', { platform: 'tts' })
  }
  return { from: Number(match[1]), to: Number(match[2]), token: match[3] as string }
}
