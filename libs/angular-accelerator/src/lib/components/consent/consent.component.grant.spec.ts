import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed'
import { ChangeDetectionStrategy, Component, signal } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { expectNoAxeViolations } from '@onecx/angular-testing'
import { TranslateModule, TranslateService } from '@ngx-translate/core'
import { ButtonModule } from '@openng/optimus-ui/button'
import { RippleModule } from '@openng/optimus-ui/ripple'
import { OcxConsentHarness, provideTranslateTestingService } from '../../../../testing'
import { ConsentChangedEvent, ConsentComponent } from './consent.component'

const url = 'https://tile.openstreetmap.org'
const translations = {
  OCX_CONSENT: { TITLE: 'Consent title', MESSAGE: 'Load {{url}}', AGREE: 'Agree', WITHDRAW: 'Withdraw' },
  CUSTOM: { TITLE: 'Custom title', MESSAGE: 'Custom message', AGREE: 'Custom agree' },
}

@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<ocx-consent [url]="url()" [purpose]="purpose()" (consentChanged)="events.push($event)">
    <p class="projected">map</p>
    <a ocx-consent-info href="/privacy">Privacy</a>
  </ocx-consent>`,
})
class HostComponent {
  url = signal(url)
  purpose = signal<string | undefined>(undefined)
  events: ConsentChangedEvent[] = []
}

describe('ConsentComponent gating and grant', () => {
  let fixture: ComponentFixture<HostComponent>

  beforeEach(async () => {
    localStorage.clear()
    await TestBed.configureTestingModule({
      declarations: [HostComponent, ConsentComponent],
      imports: [ButtonModule, RippleModule, TranslateModule],
      providers: [provideTranslateTestingService({ en: translations })],
    }).compileComponents()
    TestBed.inject(TranslateService).use('en')
  })

  afterEach(() => localStorage.clear())

  function render(inputs: { url?: string; purpose?: string } = {}) {
    fixture = TestBed.createComponent(HostComponent)
    fixture.componentInstance.url.set(inputs.url ?? url)
    fixture.componentInstance.purpose.set(inputs.purpose)
    fixture.detectChanges()
    return fixture.nativeElement as HTMLElement
  }

  const store = (...entries: unknown[]) => localStorage.setItem('onecx-consent', JSON.stringify(entries))
  const stored = () => JSON.parse(localStorage.getItem('onecx-consent') ?? 'null')
  const text = (selector: string) => fixture.nativeElement.querySelector(selector)?.textContent.trim()
  const isShown = () => !!fixture.nativeElement.querySelector('.projected')
  const events = () => fixture.componentInstance.events

  async function agree() {
    const harness = await TestbedHarnessEnvironment.harnessForFixture(fixture, OcxConsentHarness)
    await harness.clickAgree()
  }

  it('given no stored consent, when rendered, then the prompt replaces the projected content', () => {
    const element = render()

    expect(isShown()).toBe(false)
    expect(text('h2')).toBe('Consent title')
    expect(text('button')).toBe('Agree')
    expect(element.querySelector('button')?.getAttribute('aria-label')).toBe('Agree')
    expect(text('[ocx-consent-info]')).toBe('Privacy')
  })

  it('given the prompt, when rendered, then the message names the URL in a polite live region', () => {
    render()

    expect(text('p[aria-live="polite"]')).toBe(`Load ${url}`)
  })

  it('given the prompt, when rendered, then its section is labelled by title and described by message', () => {
    const element = render()

    const section = element.querySelector('section') as HTMLElement

    expect(section.getAttribute('aria-labelledby')).toBe(element.querySelector('h2')?.id)
    expect(section.getAttribute('aria-describedby')).toBe(element.querySelector('p')?.id)
    expect(element.querySelector('h2')?.id).not.toBe('')
    expect(element.querySelector('p')?.id).not.toBe('')
  })

  it.each([1, 2, 3, 4, 5, 6])('given heading level %i, when rendered, then the title has that level', (level) => {
    const consent = TestBed.createComponent(ConsentComponent)
    consent.componentRef.setInput('url', url)
    consent.componentRef.setInput('titleHeadingLevel', level)

    consent.detectChanges()

    const headings = consent.nativeElement.querySelectorAll('h1, h2, h3, h4, h5, h6')
    expect([...headings].map((h) => [h.tagName, h.textContent.trim()])).toStrictEqual([[`H${level}`, 'Consent title']])
  })

  it('given own translation keys, when rendered, then their texts are shown', () => {
    const consent = TestBed.createComponent(ConsentComponent)
    consent.componentRef.setInput('url', url)
    consent.componentRef.setInput('titleKey', 'CUSTOM.TITLE')
    consent.componentRef.setInput('messageKey', 'CUSTOM.MESSAGE')
    consent.componentRef.setInput('agreeKey', 'CUSTOM.AGREE')

    consent.detectChanges()

    const shown = [...consent.nativeElement.querySelectorAll('h2, p, button')].map((e) => e.textContent.trim())
    expect(shown).toStrictEqual(['Custom title', 'Custom message', 'Custom agree'])
  })

  it('given a purpose, when the user agrees, then consent is stored, announced and the content shown', async () => {
    render({ purpose: 'maps' })

    await agree()

    expect(stored()).toStrictEqual([`${url}::maps`])
    expect(isShown()).toBe(true)
    expect(events()).toStrictEqual([{ url, purpose: 'maps', hasConsent: true }])
  })

  it('given no purpose and another stored entry, when the user agrees, then the URL is added', async () => {
    store('https://other.test')
    render()

    await agree()

    expect(stored()).toStrictEqual(['https://other.test', url])
    expect(events()).toStrictEqual([{ url, purpose: undefined, hasConsent: true }])
  })

  it.each([
    [' https://a.test ', 'https://a.test'],
    ['https://Example.COM/path/?q=1#part', 'https://example.com/path'],
    ['app://MyHost/page', 'app://myhost/page'],
    [' not a url/ ', 'not a url'],
    ['maps/tiles/', 'maps/tiles'],
  ])('given the URL "%s", when the user agrees, then "%s" is stored', async (given, normalized) => {
    render({ url: given })

    await agree()

    expect(stored()).toStrictEqual([normalized])
    expect(events()).toStrictEqual([{ url: normalized, purpose: undefined, hasConsent: true }])
  })

  it.each([
    [`${url}::maps`, 'maps'],
    ['https://TILE.openstreetmap.org/?layer=1#top', undefined],
    [`${url}::maps`, undefined],
    [`${url}::maps::osm`, 'maps::osm'],
  ])('given the stored entry "%s", when rendered with purpose %s, then the content is shown', (entry, purpose) => {
    store(entry)

    render({ purpose })

    expect(isShown()).toBe(true)
    expect(text('section')).toBeUndefined()
  })

  it.each([
    [[`${url}::maps`], 'ads'],
    [[url], 'maps'],
    [[`${url}::maps::osm`], 'maps'],
    [['https://tile.openstreetmap.org/other'], undefined],
    [[1, 2], undefined],
    [[url, 2], undefined],
  ])('given the stored entries %o, when rendered with purpose %s, then the prompt is shown', (entries, purpose) => {
    store(...entries)

    render({ purpose })

    expect(isShown()).toBe(false)
    expect(text('button')).toBe('Agree')
  })

  it.each(['not json', '{"url":true}'])('given the stored text %s, when rendered, then the prompt is shown', (raw) => {
    localStorage.setItem('onecx-consent', raw)

    render()

    expect(isShown()).toBe(false)
    expect(text('button')).toBe('Agree')
  })

  it('given an unreadable storage, when the user agrees, then only the new entry is stored', async () => {
    localStorage.setItem('onecx-consent', 'not json')
    render()

    await agree()

    expect(stored()).toStrictEqual([url])
  })

  it('given a stored empty entry, when rendered with a blank URL, then the prompt is shown', () => {
    store('')

    render({ url: '   ' })

    expect(isShown()).toBe(false)
  })

  it('given a blank URL, when the user agrees, then nothing is stored or announced', async () => {
    render({ url: '   ' })

    await agree()

    expect(stored()).toBeNull()
    expect(events()).toStrictEqual([])
  })

  // "//" is shortened to "/", which is shortened to nothing when the storage entry is built
  it('given a URL of slashes only, when the user agrees, then no empty entry is stored', async () => {
    store('https://other.test')
    render({ url: '//', purpose: 'maps' })

    await agree()

    expect(stored()).toStrictEqual(['https://other.test'])
  })

  it('given consent was stored after rendering, when the user agrees, then it is not stored twice', async () => {
    render()
    store(url)

    await agree()

    expect(stored()).toStrictEqual([url])
    expect(events()).toStrictEqual([])
  })

  it('given the prompt, when checked for accessibility, then there are no violations', async () => {
    const element = render()

    await expectNoAxeViolations(element)
  })
})
