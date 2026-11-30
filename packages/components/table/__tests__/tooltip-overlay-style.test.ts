import assert from 'node:assert/strict'
import test from 'node:test'

import { getTooltipOverlayStyle } from '../src/components/Body/tooltipOverlayStyle'

test('tooltip overlayStyle is preserved when allowEnter is true', () => {
  assert.deepEqual(getTooltipOverlayStyle({ overlayStyle: { color: 'red' } }, true), {
    color: 'red',
  })
})

test('tooltip overlayStyle is merged with pointerEvents when allowEnter is false', () => {
  assert.deepEqual(getTooltipOverlayStyle({ overlayStyle: { color: 'red' } }, false), {
    color: 'red',
    pointerEvents: 'none',
  })
})
