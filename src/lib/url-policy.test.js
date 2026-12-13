import test from 'node:test'
import assert from 'node:assert/strict'
import { isAllowedUrl } from './url-policy.js'

test('refuses protocol-relative urls', () => {
  assert.equal(isAllowedUrl('//evil.test/x'), false)
})

test('refuses backslash-prefixed urls', () => {
  assert.equal(isAllowedUrl('\\evil.test/x'), false)
  assert.equal(isAllowedUrl(' \\\\evil.test/x'), false)
})

test('allows http, https, mailto and relative paths', () => {
  assert.equal(isAllowedUrl('https://example.com/a'), true)
  assert.equal(isAllowedUrl('http://example.com/a'), true)
  assert.equal(isAllowedUrl('mailto:a@b.test'), true)
  assert.equal(isAllowedUrl('/local/page'), true)
  assert.equal(isAllowedUrl('images/a.png'), true)
  assert.equal(isAllowedUrl('#section'), true)
})

test('refuses other schemes and empty values', () => {
  assert.equal(isAllowedUrl('javascript:alert(1)'), false)
  assert.equal(isAllowedUrl('data:text/html;base64,PHNjcmlwdD4='), false)
  assert.equal(isAllowedUrl(''), false)
  assert.equal(isAllowedUrl(null), false)
})
