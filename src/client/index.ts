import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-slots'
import { createElement, useEffect, useRef } from 'react'

const slot = 'conversation.input.overlay'
export const inject = ['slots']

export function apply(ctx: Context) {
  ctx.slots.inject(slot, () => ctx.slots.register({ name: slot, id: 'dsh-mobile-composer-focus' }, FocusGuard))
}

function FocusGuard({ sessionId }: { sessionId: string }) {
  const anchor = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    // The parent InputBar restores focus in its effect. Run once after that batch, before the next tap.
    queueMicrotask(() => {
      anchor.current?.closest('[data-composer-card]')
        ?.querySelector<HTMLElement>('[data-composer-input]:focus')?.blur()
    })
  }, [sessionId])
  return createElement('span', { hidden: true, ref: anchor })
}
