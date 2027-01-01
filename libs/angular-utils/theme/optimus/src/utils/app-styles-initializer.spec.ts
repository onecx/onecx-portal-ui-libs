import { inject, provideEnvironmentInitializer, Provider } from '@angular/core'
import { fakeAsync, TestBed, tick } from '@angular/core/testing'
import { ReplaySubject } from 'rxjs'
import { AppStateService } from '@onecx/angular-integration-interface'
import { provideAppStateServiceMock } from '@onecx/angular-integration-interface/mocks'
import { REMOTE_COMPONENT_CONFIG, RemoteComponentConfig, SKIP_STYLE_SCOPING } from '@onecx/angular-utils'
import { dataAppStylesAttribute, dataAppStylesKey } from '@onecx/angular-utils/style'
import { provideAppStylesInitializer } from './app-styles-initializer'

const css = ':root{--p-primary-color:#ababab}'
const mfeScope = 'mfe|mfe-ui'
const remoteScope = 'remote|rc-ui'

const settle = () => new Promise<void>((resolve) => setTimeout(resolve))

function addStyle(scopeId: string, content: string): HTMLStyleElement {
  const style = document.createElement('style')
  style.dataset[dataAppStylesKey] = scopeId
  style.textContent = content
  document.head.appendChild(style)
  return style
}

function remoteComponentProvider(): Provider {
  const config = new ReplaySubject<RemoteComponentConfig>(1)
  config.next({ appId: 'rc-ui', productName: 'remote', permissions: [], baseUrl: 'rc' })
  return { provide: REMOTE_COMPONENT_CONFIG, useValue: config }
}

const publishMfe = () =>
  inject(AppStateService).currentMfe$.publish({
    appId: 'mfe-ui',
    productName: 'mfe',
    mountPath: '/mfe',
    remoteBaseUrl: '/mfe/',
    baseHref: '/mfe/',
    shellName: 'portal',
  })

function configure(...providers: Provider[]): void {
  TestBed.configureTestingModule({
    providers: [
      provideAppStateServiceMock(),
      provideEnvironmentInitializer(publishMfe),
      provideAppStylesInitializer(),
      ...providers,
    ],
  })
}

async function initialize(...providers: Provider[]): Promise<void> {
  configure(...providers)
  TestBed.inject(AppStateService)
  await settle()
}

describe('provideAppStylesInitializer', () => {
  afterEach(() => {
    document.head.querySelectorAll(`style[${dataAppStylesAttribute}]`).forEach((style) => style.remove())
  })

  it('given an MFE scope, when the environment initializes, then its style uses the variable prefix of the scope', async () => {
    const style = addStyle(mfeScope, css)

    await initialize()

    expect(style.textContent).toBe(':root{--mfe-mfe-ui-primary-color:#ababab}')
  })

  it('given a remote component, when the environment initializes, then its style uses the prefix of the remote component', async () => {
    const mfeStyle = addStyle(mfeScope, css)
    const remoteStyle = addStyle(remoteScope, css)

    await initialize(remoteComponentProvider())

    expect(remoteStyle.textContent).toBe(':root{--remote-rc-ui-primary-color:#ababab}')
    expect(mfeStyle.textContent).toBe(css)
  })

  it('given style scoping is skipped, when the environment initializes, then existing styles stay unchanged', async () => {
    const shellStyle = addStyle('', css)
    const mfeStyle = addStyle(mfeScope, css)

    await initialize({ provide: SKIP_STYLE_SCOPING, useValue: true })

    expect(shellStyle.textContent).toBe(css)
    expect(mfeStyle.textContent).toBe(css)
  })

  it('given no style element for the scope, when the environment initializes, then it completes and creates none', fakeAsync(() => {
    configure()

    TestBed.inject(AppStateService)

    expect(() => tick()).not.toThrow()
    expect(document.head.querySelectorAll(`style[${dataAppStylesAttribute}]`)).toHaveLength(0)
  }))

  it('given an empty style element, when the environment initializes, then it stays empty', async () => {
    const style = addStyle(mfeScope, '')

    await initialize()

    expect(style.textContent).toBe('')
  })
})
