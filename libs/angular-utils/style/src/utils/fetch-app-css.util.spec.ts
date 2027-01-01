import { HttpClient, HttpHeaders, HttpResponse, provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { createCssRequestHeaders, fetchAppCss, isResponseValidCss } from './fetch-app-css.util'

const appUrl = 'http://host/app'
const stylesUrl = 'http://host/app/styles.css'
const css = 'a{color:red}'

describe('fetchAppCss', () => {
  let http: HttpClient
  let httpMock: HttpTestingController

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] })
    http = TestBed.inject(HttpClient)
    httpMock = TestBed.inject(HttpTestingController)
  })

  afterEach(() => httpMock.verify())

  it('given an application with styles, when fetched, then the css of its styles.css is resolved', async () => {
    const result = fetchAppCss(http, appUrl)
    const request = httpMock.expectOne(stylesUrl)
    request.flush(css, { headers: { 'Content-Type': 'text/css; charset=utf-8' } })

    await expect(result).resolves.toBe(css)
    expect(request.request.method).toBe('GET')
    expect(request.request.responseType).toBe('text')
    expect(request.request.headers.get('Accept')).toBe('text/css')
  })

  it('given an application url ending with a slash, when fetched, then the request path has one slash', async () => {
    const result = fetchAppCss(http, `${appUrl}/`)
    httpMock.expectOne(stylesUrl).flush(css, { headers: { 'Content-Type': 'text/css' } })

    await expect(result).resolves.toBe(css)
  })

  it('given an html fallback page, when fetched, then nothing is resolved', async () => {
    const result = fetchAppCss(http, appUrl)
    httpMock.expectOne(stylesUrl).flush('<html></html>', { headers: { 'Content-Type': 'text/html' } })

    await expect(result).resolves.toBeUndefined()
  })

  it('given a response without content type, when fetched, then nothing is resolved', async () => {
    const result = fetchAppCss(http, appUrl)
    httpMock.expectOne(stylesUrl).flush(css)

    await expect(result).resolves.toBeUndefined()
  })

  it('given a missing styles.css, when fetched, then nothing is resolved', async () => {
    const result = fetchAppCss(http, appUrl)
    httpMock.expectOne(stylesUrl).flush('missing', { status: 404, statusText: 'Not Found' })

    await expect(result).resolves.toBeUndefined()
  })

  it('given a network error, when fetched, then nothing is resolved', async () => {
    const result = fetchAppCss(http, appUrl)
    httpMock.expectOne(stylesUrl).error(new ProgressEvent('error'))

    await expect(result).resolves.toBeUndefined()
  })
})

describe('isResponseValidCss', () => {
  it.each([
    ['text/css', true],
    ['text/css; charset=utf-8', true],
    ['text/html', false],
  ])('given the content type %s, when checked, then the result is %s', (contentType, valid) => {
    const response = new HttpResponse({ headers: new HttpHeaders({ 'Content-Type': contentType }) })

    expect(isResponseValidCss(response)).toBe(valid)
  })

  it('given no content type, when checked, then the result is false', () => {
    expect(isResponseValidCss(new HttpResponse())).toBe(false)
  })
})

describe('createCssRequestHeaders', () => {
  it('given nothing, when created, then the headers only accept css', () => {
    const headers = createCssRequestHeaders()

    expect(headers.keys()).toEqual(['Accept'])
    expect(headers.get('Accept')).toBe('text/css')
  })
})
