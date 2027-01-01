import {
  buildPortalMessagePayload,
  buildTranslatedMessage,
  resolveTranslation,
  TranslateFn,
} from './portal-message.utils'

const describeTranslation: TranslateFn = async (key, params) => `${key} ${JSON.stringify(params)}`

describe('buildPortalMessagePayload', () => {
  it('given a message, when the payload is built, then it carries the fields, severity, summary and detail', () => {
    const message = { summaryKey: 'TITLE', life: 5000, sticky: true }

    const result = buildPortalMessagePayload('success', message, 'Title', 'Text')

    expect(result).toEqual({
      summaryKey: 'TITLE',
      life: 5000,
      sticky: true,
      severity: 'success',
      summary: 'Title',
      detail: 'Text',
    })
  })

  it('given no summary and detail, when the payload is built, then both are undefined', () => {
    const result = buildPortalMessagePayload('info', {})

    expect(result).toStrictEqual({ severity: 'info', summary: undefined, detail: undefined })
  })
})

describe('resolveTranslation', () => {
  it('given a key with params, when resolved, then the translated text is returned', async () => {
    const result = await resolveTranslation(describeTranslation, 'TITLE', { name: 'A' })

    expect(result).toBe('TITLE {"name":"A"}')
  })

  it('given a synchronous translate function, when resolved, then its text is returned', async () => {
    const result = await resolveTranslation(() => 'Title', 'TITLE')

    expect(result).toBe('Title')
  })

  it('given a key without translation, when resolved, then undefined is returned', async () => {
    const result = await resolveTranslation(() => undefined, 'TITLE')

    expect(result).toBeUndefined()
  })

  it('given no key, when resolved, then undefined is returned without translating', async () => {
    const translate = vi.fn<TranslateFn>()

    const result = await resolveTranslation(translate)

    expect(result).toBeUndefined()
    expect(translate).not.toHaveBeenCalled()
  })

  it('given no translate function, when resolved, then the key is returned', async () => {
    const result = await resolveTranslation(undefined, 'TITLE')

    expect(result).toBe('TITLE')
  })
})

describe('buildTranslatedMessage', () => {
  it('given summary and detail keys, when built, then each is translated with its own params', async () => {
    const message = {
      summaryKey: 'TITLE',
      summaryParameters: { a: 1 },
      detailKey: 'TEXT',
      detailParameters: { b: 2 },
    }

    const result = await buildTranslatedMessage('error', message, describeTranslation)

    expect(result).toEqual({ ...message, severity: 'error', summary: 'TITLE {"a":1}', detail: 'TEXT {"b":2}' })
  })

  it('given no translate function, when built, then the keys are used as texts', async () => {
    const result = await buildTranslatedMessage('warn', { summaryKey: 'TITLE', detailKey: 'TEXT' })

    expect(result).toMatchObject({ severity: 'warn', summary: 'TITLE', detail: 'TEXT' })
  })

  it('given a message without keys, when built, then summary and detail are undefined', async () => {
    const result = await buildTranslatedMessage('info', { id: 'x' }, describeTranslation)

    expect(result).toStrictEqual({ id: 'x', severity: 'info', summary: undefined, detail: undefined })
  })
})
