import assert from 'node:assert/strict'
import { test } from 'node:test'
import { toTiktokSearchOrdersParams } from '../order/order.params-mapper.js'

test('toTiktokSearchOrdersParams memetakan status + limit', () => {
  const params = toTiktokSearchOrdersParams({ page: 2, limit: 25, status: 'shipped' })
  assert.equal(params['page_size'], 25)
  assert.equal(params['order_status'], 'IN_TRANSIT')
  assert.equal(typeof params['create_time_ge'], 'number')
  assert.equal(typeof params['create_time_lt'], 'number')
})

test('toTiktokSearchOrdersParams tanpa status → order_status tidak dikirim', () => {
  const params = toTiktokSearchOrdersParams({ page: 1, limit: 10 })
  assert.equal(params['order_status'], undefined)
})

test('toTiktokSearchOrdersParams status failed → order_status tidak didukung, di-omit', () => {
  const params = toTiktokSearchOrdersParams({ page: 1, limit: 10, status: 'failed' })
  assert.equal(params['order_status'], undefined)
})

test('toTiktokSearchOrdersParams override window updatedFrom/updatedTo', () => {
  const params = toTiktokSearchOrdersParams({ page: 1, limit: 10, updatedFrom: 1700000000, updatedTo: 1700000500 })
  assert.equal(params['update_time_ge'], 1700000000)
  assert.equal(params['update_time_lt'], 1700000500)
  assert.equal(params['create_time_ge'], undefined)
})

test('toTiktokSearchOrdersParams memakai jendela waktu dan token dari cursor', () => {
  const params = toTiktokSearchOrdersParams({ page: 2, limit: 10, cursor: 'u:100:200:abc:def=' })
  assert.equal(params['update_time_ge'], 100)
  assert.equal(params['update_time_lt'], 200)
  assert.equal(params['page_token'], 'abc:def=')
})

test('toTiktokSearchOrdersParams menolak cursor rusak', () => {
  assert.throws(() => toTiktokSearchOrdersParams({ page: 2, limit: 10, cursor: 'rusak' }))
})
