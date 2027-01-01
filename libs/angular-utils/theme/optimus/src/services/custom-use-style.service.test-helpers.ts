import { Provider } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { ReplaySubject } from 'rxjs'
import { AppStateService } from '@onecx/angular-integration-interface'
import { provideAppStateServiceMock } from '@onecx/angular-integration-interface/mocks'
import { REMOTE_COMPONENT_CONFIG, RemoteComponentConfig, SKIP_STYLE_SCOPING } from '@onecx/angular-utils'
import { THEME_OVERRIDES, ThemeOverrides } from '../utils/application-config'
import { CustomUseStyle } from './custom-use-style.service'

export interface ScopeCase {
  scope: string
  styleId: string
  nameSuffix: string
  prefix: string
  providers: () => Provider[]
}

function remoteComponentProvider(): Provider {
  const config = new ReplaySubject<RemoteComponentConfig>(1)
  config.next({ appId: 'rc-ui', productName: 'remote', permissions: [], baseUrl: 'rc' })
  return { provide: REMOTE_COMPONENT_CONFIG, useValue: config }
}

export const shellCase: ScopeCase = {
  scope: 'the shell',
  styleId: 'shell-ui',
  nameSuffix: '',
  prefix: '--p-',
  providers: () => [{ provide: SKIP_STYLE_SCOPING, useValue: true }],
}

export const mfeCase: ScopeCase = {
  scope: 'an MFE',
  styleId: 'test|test-ui',
  nameSuffix: '-test|test-ui',
  prefix: '--test-test-ui-',
  providers: () => [],
}

const remoteCase: ScopeCase = {
  scope: 'a remote component',
  styleId: 'remote|rc-ui',
  nameSuffix: '-remote|rc-ui',
  prefix: '--remote-rc-ui-',
  providers: () => [remoteComponentProvider()],
}

export const scopeCases = [shellCase, remoteCase, mfeCase]

export const variablesCss = ":root{--p-primary-color: '#ababab';}"

export const redOverrides = { semantic: { primaryColor: 'red' } }

/** Creates the service in the given scope; an MFE is always current, so other scopes must not use it. */
export async function createUseStyle(
  scopeCase: ScopeCase,
  overrides?: ThemeOverrides,
  extraProviders: Provider[] = []
): Promise<CustomUseStyle> {
  TestBed.configureTestingModule({
    providers: [
      provideAppStateServiceMock(),
      ...scopeCase.providers(),
      ...(overrides ? [{ provide: THEME_OVERRIDES, useValue: overrides }] : []),
      ...extraProviders,
    ],
  })
  await TestBed.inject(AppStateService).currentMfe$.publish({
    appId: 'test-ui',
    productName: 'test',
    mountPath: '/test',
    remoteBaseUrl: '/test/',
    baseHref: '/test/',
    shellName: 'portal',
  })
  return TestBed.inject(CustomUseStyle)
}

export const settle = () => new Promise<void>((resolve) => setTimeout(resolve))

export const compact = (css: string | null | undefined) => css?.replace(/\s+/g, '')

const scopeSelector = (styleId: string) =>
  `([data-style-id="${styleId}"][data-no-portal-layout-styles]) to ([data-style-isolation])`

export const scopedCss = (styleId: string, css: string) => compact(`@scope${scopeSelector(styleId)}{${css}}`)

export const supportsCss = (styleId: string, css: string) =>
  compact(`@supports (@scope${scopeSelector(styleId)}){${css}}`)

export const styleElements = () => Array.from(document.head.querySelectorAll('style'))

export const overrideElements = () =>
  Array.from(document.head.querySelectorAll<HTMLStyleElement>('style[data-variable-override-id]'))

export function removeStyleElements(): void {
  styleElements().forEach((style) => style.remove())
}
