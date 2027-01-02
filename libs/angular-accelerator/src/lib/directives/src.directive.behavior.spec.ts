import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { ChangeDetectionStrategy, Component } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import type { MockInstance } from 'vitest'
import { SrcDirective } from './src.directive'

@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<img [ocxSrc]="src" (error)="errorCount = errorCount + 1" />`,
})
class HostComponent {
  src: string | undefined
  errorCount = 0
}

const ok = { status: 200, statusText: 'OK' }

describe('SrcDirective', () => {
  let fixture: ComponentFixture<HostComponent>
  let http: HttpTestingController
  let revokeSpy: MockInstance
  let image: HTMLImageElement

  function show(src: string | undefined) {
    fixture.componentInstance.src = src
    fixture.detectChanges()
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [HostComponent, SrcDirective],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    })
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock')
    revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
    http = TestBed.inject(HttpTestingController)
    fixture = TestBed.createComponent(HostComponent)
    fixture.detectChanges()
    image = fixture.nativeElement.querySelector('img')
  })

  afterEach(() => {
    http.verify()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('given no source when rendered then the image is hidden and nothing is requested', () => {
    show(undefined)

    expect(image.style.visibility).toBe('hidden')
    expect(image.getAttribute('src')).toBeNull()
  })

  it('given a same origin source when rendered then it is requested as a blob', () => {
    show('/assets/a.png')

    const request = http.expectOne('/assets/a.png')
    expect(request.request.method).toBe('GET')
    expect(request.request.responseType).toBe('blob')
    expect(image.style.visibility).toBe('hidden')
  })

  it('given a pending request when the server answers with a blob then the image shows it', () => {
    show('/assets/a.png')

    http.expectOne('/assets/a.png').flush(new Blob(['x']), ok)

    expect(image.getAttribute('src')).toBe('blob:mock')
    expect(image.style.visibility).toBe('initial')
    expect(fixture.componentInstance.errorCount).toBe(0)
    expect(revokeSpy).not.toHaveBeenCalled()
  })

  it('given a shown blob when the image has loaded then the blob url is released once', () => {
    show('/assets/a.png')
    http.expectOne('/assets/a.png').flush(new Blob(['x']), ok)

    image.dispatchEvent(new Event('load'))
    image.dispatchEvent(new Event('load'))

    expect(revokeSpy.mock.calls).toStrictEqual([['blob:mock']])
  })

  it('given a pending request when the server answers 204 then the error output emits', () => {
    show('/assets/a.png')

    http.expectOne('/assets/a.png').flush(null, { status: 204, statusText: 'No Content' })

    expect(fixture.componentInstance.errorCount).toBe(1)
    expect(image.getAttribute('src')).toBeNull()
  })

  it('given a pending request when the server answers another success status then no image is set', () => {
    show('/assets/a.png')

    http.expectOne('/assets/a.png').flush(new Blob(['x']), { status: 201, statusText: 'Created' })

    expect(image.getAttribute('src')).toBeNull()
    expect(image.style.visibility).toBe('initial')
    expect(fixture.componentInstance.errorCount).toBe(0)
  })

  it('given a pending request when the server answers 404 then the error output emits', () => {
    show('/assets/a.png')

    http.expectOne('/assets/a.png').flush(new Blob([]), { status: 404, statusText: 'Not Found' })

    expect(fixture.componentInstance.errorCount).toBe(1)
    expect(image.style.visibility).toBe('hidden')
  })

  it('given a cross origin source when rendered then the image loads it directly', () => {
    show('https://other.example/a.png')

    http.expectNone('https://other.example/a.png')
    expect(image.getAttribute('src')).toBe('https://other.example/a.png')
    expect(image.style.visibility).toBe('initial')
  })

  it('given a source that is no valid url when rendered then the image gets it directly', () => {
    show('http://[invalid-url')

    expect(image.getAttribute('src')).toBe('http://[invalid-url')
    expect(image.style.visibility).toBe('initial')
  })

  it('given a page without a hostname when a source is set then nothing is loaded', () => {
    vi.stubGlobal('location', { origin: 'null', hostname: '' })

    show('/assets/a.png')

    expect(image.getAttribute('src')).toBeNull()
    expect(image.style.visibility).toBe('hidden')
  })
})
