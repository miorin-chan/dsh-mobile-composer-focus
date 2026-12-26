import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import {
  createTestContext,
  installDomEnvironment,
  loadClientBundle,
} from '@miorin/dsh-plugin-test-kit'

const dom = installDomEnvironment({ fromUrl: import.meta.url })
after(() => { dom.restore() })

const bundle = loadClientBundle(new URL('../client.js', import.meta.url), {
  expectedId: '@miorin/dsh-mobile-composer-focus',
})
const h = bundle.react.createElement

test('releases only opening focus in the current composer and leaves later clicks alone', async t => {
  const ctx = createTestContext()
  bundle.plugin.apply(ctx)
  const entry = ctx.slots.require('conversation.input.overlay')
  assert.equal(entry.options.id, 'dsh-mobile-composer-focus')

  const roots = bundle.createRootManager()
  t.after(async () => {
    await roots.unmountAllAsync()
    ctx.disposeSync()
    ctx.assertClean()
  })

  // Mirrors parent InputBar restoring focus right after child effects run.
  let editor!: HTMLTextAreaElement
  let restoreFocusOnEffect = false
  const FocusGuard = entry.component
  function Parent({ sessionId, tick }: { sessionId: string; tick: number }) {
    const inputRef = bundle.react.useRef<HTMLTextAreaElement>(null)
    bundle.react.useEffect(() => {
      editor = inputRef.current!
      if (restoreFocusOnEffect) inputRef.current?.focus()
    }, [sessionId, tick])
    return h(
      'div',
      { 'data-composer-card': '' },
      h('textarea', { 'data-composer-input': '', ref: inputRef }),
      h(FocusGuard, { sessionId }),
    )
  }

  restoreFocusOnEffect = true
  const view = await roots.mountAsync(h(Parent, { sessionId: 'first', tick: 0 }))
  await Promise.resolve()
  assert.ok(dom.document.activeElement !== editor, 'opening focus must be released')

  // User clicks the field inside the same session; re-rendering must not blur it.
  restoreFocusOnEffect = false
  editor.focus()
  await roots.act(async () => { view.root.render(h(Parent, { sessionId: 'first', tick: 1 })) })
  assert.ok(dom.document.activeElement === editor, 'later click in same session stays focused')

  // Switching session releases focus again.
  await roots.act(async () => { view.root.render(h(Parent, { sessionId: 'second', tick: 2 })) })
  assert.ok(dom.document.activeElement !== editor, 'switching session releases focus')

  // Unmounting before the microtask drains leaves the focused input untouched.
  editor.focus()
  await roots.act(async () => { view.root.render(h(Parent, { sessionId: 'third', tick: 3 })) })
  await roots.unmountAllAsync()
  dom.document.body.append(editor)
  editor.focus()
  await Promise.resolve()
  assert.ok(dom.document.activeElement === editor, 'unmounted guard leaves focus alone')
  editor.remove()
})
