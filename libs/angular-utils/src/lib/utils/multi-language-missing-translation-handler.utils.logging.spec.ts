import { provideTranslateService } from '@ngx-translate/core'
import { createLogger } from './logger.utils'
import {
  appContext,
  provideIdentifiers,
  setupHandler,
} from './multi-language-missing-translation-handler.utils.test-helpers'

const logger = vi.hoisted(() => ({ debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() }))

vi.mock('./logger.utils', () => ({ createLogger: vi.fn(() => logger) }))

describe('MultiLanguageMissingTranslationHandler logging', () => {
  function setupWithLocale(...providers: Parameters<typeof setupHandler>) {
    const setup = setupHandler(provideIdentifiers(appContext), ...providers)
    setup.publishProfile({ locales: ['en'] })
    return setup
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('given a handler, when created, then it logs under its own name', () => {
    setupWithLocale()

    expect(createLogger).toHaveBeenCalledWith('MultiLanguageMissingTranslationHandler')
  })

  it('given a locale without the key, when resolved, then a warning names key and language', async () => {
    const setup = setupWithLocale()

    await setup.resolve('missing.key')

    expect(logger.warn).toHaveBeenCalledWith('No translation found for key: missing.key in language: en')
  })

  it('given no locale with the key, when resolved, then a warning carries the error', async () => {
    const setup = setupWithLocale()

    await setup.resolve('missing.key')

    const error = new Error('No translation found for key: missing.key')
    expect(logger.warn).toHaveBeenCalledWith('No translation found for key:', 'missing.key', error)
  })

  it('given no configured loader, when resolved, then a warning says so', async () => {
    const setup = setupWithLocale(provideTranslateService())

    await setup.resolve('missing.key')

    expect(logger.warn).toHaveBeenCalledWith('No translation loader configured')
  })

  it('given a configured loader, when resolved, then no loader warning is logged', async () => {
    const setup = setupWithLocale()
    setup.loader.tables = {}

    await setup.resolve('missing.key')

    expect(logger.warn).not.toHaveBeenCalledWith('No translation loader configured')
  })
})
