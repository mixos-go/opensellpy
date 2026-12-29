import { ValidationError, type ListOrdersParams } from '@mixos-go/opensellpy-core'
import { toTiktokOrderStatus } from './order.status-map.js'

const DEFAULT_LOOKBACK_SECONDS = 15 * 24 * 60 * 60

/**
 * Map ListOrdersParams → params callRaw order search TikTok.
 * `page_size` selalu dikirim; window default 15 hari, bisa
 * di-override via `updatedFrom`/`updatedTo`; `order_status` di-omit saat tidak
 * dispesifikasi / tidak didukung. Halaman lanjutan memakai
 * `params.cursor`.
 */
export function toTiktokSearchOrdersParams(params: ListOrdersParams): Record<string, unknown> {
  const now = Math.floor(Date.now() / 1000)
  const cursor = params.cursor === undefined ? undefined : decodeOrderCursor(params.cursor)
  // updatedFrom/updatedTo memfilter waktu update; tanpa keduanya, waktu dibuat.
  const byUpdate =
    cursor?.byUpdate ?? (params.updatedFrom !== undefined || params.updatedTo !== undefined)
  const to = params.updatedTo ?? now
  const field = byUpdate ? 'update_time' : 'create_time'
  const out: Record<string, unknown> = {
    page_size: params.limit,
    [`${field}_ge`]: params.updatedFrom ?? to - DEFAULT_LOOKBACK_SECONDS,
    [`${field}_lt`]: to,
  }
  if (params.status !== undefined) {
    const status = toTiktokOrderStatus(params.status)
    if (status !== undefined) out['order_status'] = status
  }
  if (cursor !== undefined) {
    out[`${field}_ge`] = cursor.from
    out[`${field}_lt`] = cursor.to
    out['page_token'] = cursor.token
  }
  return out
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
    throw new ValidationError('Cursor order tidak valid', { platform: 'tts' })
  }
  return {
    byUpdate: match[1] === 'u',
    from: Number(match[2]),
    to: Number(match[3]),
    token: match[4] as string,
  }
}
