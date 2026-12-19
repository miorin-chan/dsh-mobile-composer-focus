import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import vm from 'node:vm'

test('releases only opening focus in the current composer and leaves later clicks alone', async () => {
  let focused = false
  const editor = { blur() { focused = false } }
  const card = { querySelector(selector) {
    assert.equal(selector, '[data-composer-input]:focus')
    return focused ? editor : null
  } }
  const anchor = { current: { closest(selector) { assert.equal(selector, '[data-composer-card]'); return card } } }
  let render, lastSession
  const react = {
    createElement: () => null,
    useRef: () => anchor,
    useEffect(run, [session]) {
      if (session !== lastSession) run()
      lastSession = session
    },
  }
  const slots = {
    inject(name, install) { assert.equal(name, 'conversation.input.overlay'); install() },
    register(options, component) { assert.equal(options.id, 'dsh-mobile-composer-focus'); render = component },
  }
  const load = ({ factory }) => factory(() => react).apply({ slots })
  vm.runInNewContext(readFileSync(new URL('../client.js', import.meta.url), 'utf8'), {
    window: { __ModuleLoader__: { load } }, queueMicrotask,
  })

  render({ sessionId: 'first' })
  focused = true // Parent InputBar restores focus after its children run effects.
  await Promise.resolve()
  assert.equal(focused, false)
  focused = true // User clicks the field.
  render({ sessionId: 'first' })
  await Promise.resolve()
  assert.equal(focused, true)
  render({ sessionId: 'second' })
  await Promise.resolve()
  assert.equal(focused, false)
  render({ sessionId: 'third' })
  anchor.current = null // Unmounted before the microtask runs.
  focused = true
  await Promise.resolve()
  assert.equal(focused, true)
})
