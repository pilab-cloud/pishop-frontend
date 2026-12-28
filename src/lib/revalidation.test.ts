import assert from 'node:assert/strict'
import test from 'node:test'
import {
  extractRevalidateSecret,
  parseRevalidatePayload,
  verifyRevalidateSecret,
} from './revalidation.ts'

test('verifyRevalidateSecret matches identical secrets and rejects mismatches', () => {
  assert.equal(verifyRevalidateSecret('super-secret', 'super-secret'), true)
  assert.equal(verifyRevalidateSecret(' super-secret ', 'super-secret'), true)
  assert.equal(verifyRevalidateSecret('wrong', 'super-secret'), false)
  assert.equal(verifyRevalidateSecret('', 'super-secret'), false)
  assert.equal(verifyRevalidateSecret(null, 'super-secret'), false)
  assert.equal(verifyRevalidateSecret('super-secret', ''), false)
})

test('extractRevalidateSecret reads x-revalidate-secret or Bearer token', () => {
  const h1 = new Headers({ 'x-revalidate-secret': 'tok-1' })
  assert.equal(extractRevalidateSecret(h1), 'tok-1')

  const h2 = new Headers({ authorization: 'Bearer tok-2' })
  assert.equal(extractRevalidateSecret(h2), 'tok-2')

  const h3 = new Headers({ authorization: 'Basic abc' })
  assert.equal(extractRevalidateSecret(h3), null)
})

test('parseRevalidatePayload maps product slugs to per-slug tag and path', () => {
  const res = parseRevalidatePayload({
    slug: 'laptop-lenovo-thinkpad-x1-carbon-g10-16gb-15241051',
    invalidateShelf: true,
  })
  assert.equal(res.ok, true)
  if (!res.ok) return
  assert.deepEqual(res.plan.tags, [
    'product:laptop-lenovo-thinkpad-x1-carbon-g10-16gb-15241051',
    'catalog-shelf',
  ])
  assert.deepEqual(res.plan.paths, [
    '/product/laptop-lenovo-thinkpad-x1-carbon-g10-16gb-15241051',
  ])
  assert.equal(res.plan.allProducts, false)
  assert.equal(res.plan.skipIndexNow, false)
})

test('parseRevalidatePayload honors skipIndexNow flag', () => {
  const res = parseRevalidatePayload({
    slug: 'thinkpad-x1',
    skipIndexNow: true,
  })
  assert.equal(res.ok, true)
  if (!res.ok) return
  assert.equal(res.plan.skipIndexNow, true)
})

test('parseRevalidatePayload handles allProducts and deduplicates', () => {
  const res = parseRevalidatePayload({
    slugs: ['foo', 'foo'],
    allProducts: true,
  })
  assert.equal(res.ok, true)
  if (!res.ok) return
  assert.deepEqual(res.plan.tags, ['product:foo', 'products', 'catalog-shelf'])
  assert.deepEqual(res.plan.paths, ['/product/foo'])
  assert.equal(res.plan.allProducts, true)
})

test('parseRevalidatePayload rejects empty or unsafe payloads', () => {
  assert.equal(parseRevalidatePayload({}).ok, false)
  assert.equal(parseRevalidatePayload({ slug: '../etc/passwd' }).ok, false)
  assert.equal(parseRevalidatePayload({ paths: ['product/no-leading-slash'] }).ok, false)
  assert.equal(parseRevalidatePayload({ paths: ['/product/../admin'] }).ok, false)
  assert.equal(parseRevalidatePayload({ tags: ['bad tag with spaces'] }).ok, false)
})
