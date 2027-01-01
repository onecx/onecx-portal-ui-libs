import { TestBed } from '@angular/core/testing'
import { setupThemeConfig, theme } from './theme-config.service.test-helpers'

describe('ThemeConfigService contrast guard loading', () => {
  afterEach(() => {
    vi.doUnmock('../utils/theme-contrast')
    TestBed.resetTestingModule()
  })

  it('given the guard could not be loaded, when another theme is published, then it is loaded again and checks it', async () => {
    const check = vi.fn(() => [])
    const load = vi
      .fn(() => ({ warnOnLowThemeContrast: check }))
      .mockImplementationOnce(() => {
        throw new Error('chunk not loaded')
      })
    vi.doMock('../utils/theme-contrast', load)
    const { publish } = setupThemeConfig({ isAdvancedTheming: true })
    await publish(theme)

    await publish({ ...theme, id: 'other-theme' })

    expect(load).toHaveBeenCalledTimes(2)
    expect(check).toHaveBeenCalledTimes(1)
  })
})
