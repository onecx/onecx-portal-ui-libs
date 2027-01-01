/**
 * @vitest-environment jsdom
 */

import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { firstValueFrom } from 'rxjs'
import { FakeTopic } from '@onecx/accelerator'
import { MessageTopic, type Message as PublishedMessage } from '@onecx/integration-interface'
import { PortalMessageProvider, usePortalMessage, type TranslateFn } from './portalMessageContext'

const translateWith =
  (language: string): TranslateFn =>
  (key, params) =>
    `${language}:${key}:${JSON.stringify(params)}`

function renderMessages(initialTranslate?: TranslateFn) {
  const message$: MessageTopic = FakeTopic.create<PublishedMessage>()
  const props = { translate: initialTranslate }
  const wrapper = ({ children }: { children: ReactNode }) => (
    <PortalMessageProvider value={{ message$ }} translate={props.translate}>
      {children}
    </PortalMessageProvider>
  )
  return { ...renderHook(() => usePortalMessage(), { wrapper }), message$, props }
}

describe('PortalMessageProvider topic', () => {
  it('given no supplied topic, when rendered, then a message topic is provided', () => {
    const { result } = renderHook(() => usePortalMessage(), {
      wrapper: ({ children }) => <PortalMessageProvider>{children}</PortalMessageProvider>,
    })

    expect(result.current.message$).toBeInstanceOf(MessageTopic)
  })

  it('given a supplied topic, when rendered, then it is provided', () => {
    const { result, message$ } = renderMessages()

    expect(result.current.message$).toBe(message$)
  })
})

describe('PortalMessageProvider sending', () => {
  // The warning severity is matched by its prefix: the expected value is "warn" or "warning".
  it.each([
    ['success', /^success$/],
    ['info', /^info$/],
    ['error', /^error$/],
    ['warning', /^warn/],
  ] as const)('given a message, when sent as %s, then it is published with that severity', async (method, severity) => {
    const { result, message$ } = renderMessages()

    await result.current[method]({ summaryKey: 'title', life: 5 })

    await expect(firstValueFrom(message$)).resolves.toEqual({
      summaryKey: 'title',
      life: 5,
      summary: 'title',
      detail: undefined,
      severity: expect.stringMatching(severity),
    })
  })
})

describe('PortalMessageProvider translation', () => {
  it('given a translate function, when a message is sent, then summary and detail are translated', async () => {
    const { result, message$ } = renderMessages(translateWith('de'))

    await result.current.info({
      summaryKey: 's',
      summaryParameters: { a: 1 },
      detailKey: 'd',
      detailParameters: { b: 2 },
    })

    await expect(firstValueFrom(message$)).resolves.toMatchObject({
      summary: 'de:s:{"a":1}',
      detail: 'de:d:{"b":2}',
    })
  })

  it.each(['success', 'info', 'error', 'warning'] as const)(
    'given the translate function changes, when sent as %s, then the new one is used',
    async (method) => {
      const { result, rerender, message$, props } = renderMessages(translateWith('de'))
      props.translate = translateWith('fr')
      rerender()

      await result.current[method]({ summaryKey: 's' })

      await expect(firstValueFrom(message$)).resolves.toMatchObject({ summary: 'fr:s:undefined' })
    }
  )
})

describe('usePortalMessage', () => {
  it('given no provider, when the hook is used, then it throws', () => {
    expect(() => renderHook(() => usePortalMessage())).toThrow(
      'usePortalMessage must be used within a PortalMessageProvider'
    )
  })
})
