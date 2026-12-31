import { HttpClient, provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'

import { updateStylesForMfeChange, updateStylesForRcCreation } from './app-styles-lifecycle.utils'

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
