import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildBingSiteAuthXml,
  DEFAULT_BING_SITE_VERIFICATION,
  resolveBingSiteVerification,
} from './bing-config.ts'

test('resolveBingSiteVerification falls back to default when unset, supports override and opt-out', () => {
  assert.equal(resolveBingSiteVerification({}), DEFAULT_BING_SITE_VERIFICATION)
  assert.equal(
    resolveBingSiteVerification({ BING_SITE_VERIFICATION: 'ABCDEF0123456789ABCDEF0123456789' }),
    'ABCDEF0123456789ABCDEF0123456789',
  )
  assert.equal(resolveBingSiteVerification({ BING_SITE_VERIFICATION: '' }), null)
  assert.equal(resolveBingSiteVerification({ BING_SITE_VERIFICATION: 'none' }), null)
  assert.equal(resolveBingSiteVerification({ BING_SITE_VERIFICATION: 'false' }), null)
  assert.equal(resolveBingSiteVerification({ BING_SITE_VERIFICATION: 'bad token!' }), null)
})

test('buildBingSiteAuthXml formats valid BingSiteAuth XML', () => {
  const xml = buildBingSiteAuthXml('0FB5C984996A1247FF4C3562E4289AE3')
  assert.equal(
    xml,
    '<?xml version="1.0"?>\n<users>\n\t<user>0FB5C984996A1247FF4C3562E4289AE3</user>\n</users>\n',
  )
})
