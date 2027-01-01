import { HttpClient, provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'

import { updateStylesForMfeChange, updateStylesForRcCreation } from './app-styles-lifecycle.utils'
import { createApplicationScopedCss } from './app-styles-scope.utils'
import { useStyleForMfe, useStyleForRc } from './app-styles-usage.utils'
import { addStyleToHead } from './dom-style.utils'

const css = '.title { color: red; }'
const appStyle = () => document.head.querySelector('style[data-app-styles="product|app"]')

describe.each([
  {
    name: 'updateStylesForMfeChange',
    update: (http: HttpClient) => updateStylesForMfeChange('product', 'app', http, '/app'),
  },
  {
    name: 'updateStylesForRcCreation',
    update: (http: HttpClient) => updateStylesForRcCreation('product', 'app', http, '/app', 'header'),
  },
])('$name', ({ update }) => {
  let http: HttpClient
  const stylesRequest = () => TestBed.inject(HttpTestingController).expectOne('/app/styles.css')

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] })
    http = TestBed.inject(HttpClient)
  })

  afterEach(() => {
    appStyle()?.remove()
    vi.restoreAllMocks()
  })

  it('given styles that are still loading, when the update is awaited, then it ends once they are applied', async () => {
    const completed = vi.fn()

    const updated = update(http).then(completed)
    await new Promise((resolve) => setTimeout(resolve))
    expect(completed).not.toHaveBeenCalled()
    stylesRequest().flush(css, { headers: { 'Content-Type': 'text/css' } })
    await updated

    expect(appStyle()?.textContent).toContain(css)
  })

  it('given an application without styles, when the update is awaited, then it ends without a style element', async () => {
    const updated = update(http)
    stylesRequest().flush('missing', { status: 404, statusText: 'Not Found' })

    await expect(updated).resolves.toBeUndefined()

    expect(appStyle()).toBeNull()
  })

  it('given styles that cannot be requested, when the update is awaited, then it rejects with the error', async () => {
    const error = new Error('request not possible')
    vi.spyOn(http, 'get').mockImplementation(() => {
      throw error
    })

    await expect(update(http)).rejects.toBe(error)
  })
})

describe('style lifecycle', () => {
  const scopeId = 'onecx-workspace|onecx-workspace-ui'
  const url = '/workspace'
  const rootCss = 'html{--b:2}:root{--a:1}'
  let http: HttpClient
  let httpMock: HttpTestingController

  const loadMfe = () => updateStylesForMfeChange('onecx-workspace', 'onecx-workspace-ui', http, url)
  const loadRc = () => updateStylesForRcCreation('onecx-workspace', 'onecx-workspace-ui', http, url, 'main')
  const appStyles = () => document.head.querySelectorAll<HTMLStyleElement>(`style[data-app-styles="${scopeId}"]`)
  const flushCss = () =>
    httpMock.expectOne('/workspace/styles.css').flush(rootCss, { headers: { 'Content-Type': 'text/css' } })
  const failCss = () =>
    httpMock.expectOne('/workspace/styles.css').flush('missing', { status: 404, statusText: 'Not Found' })

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] })
    http = TestBed.inject(HttpClient)
    httpMock = TestBed.inject(HttpTestingController)
  })

  afterEach(() => {
    httpMock.verify()
    document.head.querySelectorAll('style').forEach((style) => style.remove())
  })

  it('given no style of the app, when its MFE is loaded, then a scoped MFE style keeps the original css', async () => {
    const updated = loadMfe()
    flushCss()
    await updated

    expect(appStyles()).toHaveLength(1)
    const style: (HTMLStyleElement & { onecxOriginalCss?: string }) | undefined = appStyles()[0]
    expect(style?.getAttributeNames()).toEqual(['data-app-styles', 'data-mfe-styles'])
    expect(style?.textContent).toBe(createApplicationScopedCss(rootCss, scopeId))
    expect(style?.textContent).toContain(':scope{--b:2}:scope{--a:1}')
    expect(style?.onecxOriginalCss).toBe(rootCss)
  })

  it('given a style of the app exists, when its MFE is loaded, then it is reused without a request', async () => {
    const style = addStyleToHead('', { appStyles: scopeId })

    await loadMfe()

    expect(style.hasAttribute('data-mfe-styles')).toBe(true)
    httpMock.expectNone('/workspace/styles.css')
  })

  it('given styles of other apps, when another MFE is loaded, then their MFE usages end', async () => {
    const onlyMfe = addStyleToHead('', { appStyles: 'a|a' })
    const shared = addStyleToHead('', { appStyles: 'b|b' })
    useStyleForMfe(onlyMfe)
    useStyleForMfe(shared)
    useStyleForRc(shared, 'main')

    const updated = loadMfe()
    flushCss()
    await updated

    expect(onlyMfe.isConnected).toBe(false)
    expect(shared.getAttributeNames()).toEqual(['data-app-styles', 'data-slot-main-styles'])
  })

  it('given an MFE style of another app, when an RC is created, then only its slot style is added', async () => {
    const other = addStyleToHead('', { appStyles: 'a|a' })
    useStyleForMfe(other)

    const updated = loadRc()
    flushCss()
    await updated

    expect(appStyles()[0]?.getAttributeNames()).toEqual(['data-app-styles', 'data-slot-main-styles'])
    expect(other.hasAttribute('data-mfe-styles')).toBe(true)
  })

  it('given the MFE loaded the app style, when an RC of the app is created, then both share it', async () => {
    const mfeLoaded = loadMfe()
    flushCss()
    await mfeLoaded

    await loadRc()

    expect(appStyles()).toHaveLength(1)
    expect(appStyles()[0]?.getAttributeNames()).toEqual(['data-app-styles', 'data-mfe-styles', 'data-slot-main-styles'])
    httpMock.expectNone('/workspace/styles.css')
  })

  it('given an RC joined while the MFE style loads, when the request fails, then the RC keeps the style', async () => {
    const mfeLoaded = loadMfe()
    await loadRc()

    failCss()
    await mfeLoaded

    expect(appStyles()[0]?.getAttributeNames()).toEqual(['data-app-styles', 'data-slot-main-styles'])
  })
})
