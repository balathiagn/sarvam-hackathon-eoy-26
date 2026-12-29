import { test, expect } from 'vitest'
import { masking } from './privacy'
test('only masked data is prepared for common formatted identifiers', () => {
  const mask = masking()
  const raw =
    'ABCDF1234X  |  ३४५६ ७८९० १२३४ | +91-98765-43210, a@example.org, ABCD0123456, account no. 987654321012345.'
  const result = mask(raw)
  expect(result.count).toBe(6)
  expect(result.text).not.toMatch(/1234|9876|७८९|example/)
  expect(mask('A person gets ₹10,000 on 10 January 2027.').count).toBe(0)
})
test('two drafts retain the distinction between matched and changed identifiers', () => {
  const fn = masking()
  expect(fn('Aadhaar 1234 5678 9123').text).toBe(
    fn('Aadhaar 123456789123').text,
  )
  expect(fn('123456789123').text).not.toBe(fn('123456789124').text)
})
