import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed'
import { ChangeDetectionStrategy, Component, signal } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { expectNoAxeViolations } from '@onecx/angular-testing'
import { TranslateModule, TranslateService } from '@ngx-translate/core'
import { ButtonModule } from '@openng/optimus-ui/button'
import { RippleModule } from '@openng/optimus-ui/ripple'
import userEvent from '@testing-library/user-event'
import { OcxConsentHarness, provideTranslateTestingService } from '../../../../testing'
import { ConsentChangedEvent, ConsentComponent } from './consent.component'

const url = 'https://a.test'

@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<ocx-consent
    [url]="url"
    [purpose]="purpose()"
    [showWithdraw]="showWithdraw()"
    (consentChanged)="events.push($event)"
  >
    <p class="projected">Projected body</p>
  </ocx-consent>`,
})
class HostComponent {
  url = url
  purpose = signal<string | undefined>(undefined)
  showWithdraw = signal(true)
  events: ConsentChangedEvent[] = []
}

@Component({
  selector: 'ocx-consent',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<a class="cursor-pointer text-primary underline" (click)="clicks = clicks + 1">Withdraw</a>`,
})
class LegacyConsentMarkupComponent {
  clicks = 0
}

describe('ConsentComponent withdrawal', () => {
  let fixture: ComponentFixture<HostComponent>

  beforeEach(async () => {
    localStorage.clear()
    await TestBed.configureTestingModule({
      declarations: [HostComponent, ConsentComponent],
      imports: [ButtonModule, RippleModule, TranslateModule],
      providers: [
        provideTranslateTestingService({
          en: { OCX_CONSENT: { WITHDRAW: 'Withdraw consent' }, CUSTOM: { WITHDRAW: 'Revoke' } },
        }),
      ],
    }).compileComponents()
    TestBed.inject(TranslateService).use('en')
  })

  afterEach(() => localStorage.clear())

  function render(entries: string[], inputs: { purpose?: string; showWithdraw?: boolean } = {}) {
    localStorage.setItem('onecx-consent', JSON.stringify(entries))
    fixture = TestBed.createComponent(HostComponent)
    fixture.componentInstance.purpose.set(inputs.purpose)
    fixture.componentInstance.showWithdraw.set(inputs.showWithdraw ?? true)
    fixture.detectChanges()
  }

  function renderAlone(inputs: Record<string, unknown>) {
    localStorage.setItem('onecx-consent', JSON.stringify([url]))
    const consent = TestBed.createComponent(ConsentComponent)
    Object.entries({ url, ...inputs }).forEach(([name, value]) => consent.componentRef.setInput(name, value))
    consent.detectChanges()
    return consent
  }

  const stored = () => JSON.parse(localStorage.getItem('onecx-consent') ?? 'null')
  const find = (selector: string) => fixture.nativeElement.querySelector(selector) as HTMLElement | null
  const withdrawButton = () => find('.ocx-consent__withdraw') as HTMLButtonElement

  async function withdraw() {
    const harness = await TestbedHarnessEnvironment.harnessForFixture(fixture, OcxConsentHarness)
    await harness.clickWithdraw()
  }

  it('given consent for a purpose, when withdrawn, then it is removed, announced and asked again', async () => {
    render([`${url}::maps`], { purpose: 'maps' })

    await withdraw()

    expect(stored()).toStrictEqual([])
    expect(find('.projected')).toBeNull()
    expect(find('section')).not.toBeNull()
    expect(fixture.componentInstance.events).toStrictEqual([{ url, purpose: 'maps', hasConsent: false }])
  })

  it('given consent for two purposes, when one is withdrawn, then the other one stays', async () => {
    render([`${url}::maps`, `${url}::ads`], { purpose: 'maps' })

    await withdraw()

    expect(stored()).toStrictEqual([`${url}::ads`])
  })

  it('given entries of two URLs, when consent without purpose is withdrawn, then all of its URL go', async () => {
    render([url, 'https://A.test/?layer=1', `${url}::maps`, 'https://b.test'])

    await withdraw()

    expect(stored()).toStrictEqual(['https://b.test'])
    expect(fixture.componentInstance.events).toStrictEqual([{ url, purpose: undefined, hasConsent: false }])
  })

  it('given showWithdraw is false, when consent is given, then only the content is shown', () => {
    render([url], { showWithdraw: false })

    expect(find('.projected')).not.toBeNull()
    expect(withdrawButton()).toBeNull()
  })

  it('given no showWithdraw input, when consent is given, then the withdraw button is shown', () => {
    const consent = renderAlone({})

    expect(consent.nativeElement.querySelector('button').textContent.trim()).toBe('Withdraw consent')
  })

  it('given an own withdraw key, when consent is given, then its text is shown', () => {
    const consent = renderAlone({ withdrawKey: 'CUSTOM.WITHDRAW' })

    expect(consent.nativeElement.querySelector('button').textContent.trim()).toBe('Revoke')
  })

  // The button of the last rendering can still be clicked before the new URL is rendered
  it('given the URL was cleared but not yet rendered, when withdraw is clicked, then nothing changes', () => {
    const consent = renderAlone({})
    const events: ConsentChangedEvent[] = []
    consent.componentInstance.consentChanged.subscribe((event) => events.push(event))
    consent.componentRef.setInput('url', '')

    consent.nativeElement.querySelector('button').click()

    expect(stored()).toStrictEqual([url])
    expect(events).toStrictEqual([])
  })

  it('given consent, when rendered, then the withdraw control is a native button named by its text', () => {
    render([url])

    expect(withdrawButton().tagName).toBe('BUTTON')
    expect(withdrawButton().getAttribute('type')).toBe('button')
    expect(withdrawButton().hasAttribute('aria-label')).toBe(false)
  })

  it('given consent, when Tab is pressed, then the withdraw button gets the focus', async () => {
    render([url])

    await userEvent.setup().tab()

    expect(document.activeElement).toBe(withdrawButton())
  })

  it.each(['{Enter}', ' '])(
    'given the focused withdraw button, when %s is pressed, then the withdrawal is announced once',
    async (key) => {
      render([url])
      withdrawButton().focus()

      await userEvent.setup().keyboard(key)

      expect(fixture.componentInstance.events).toStrictEqual([{ url, purpose: undefined, hasConsent: false }])
    }
  )

  it('given consent, when checked for accessibility, then the button has no violations', async () => {
    render([url])

    await expectNoAxeViolations(fixture.nativeElement, {
      rules: ['button-name', 'aria-allowed-attr', 'aria-prohibited-attr'],
    })
  })

  it('given the legacy anchor markup, when the harness withdraws, then the anchor is clicked', async () => {
    const legacy = TestBed.createComponent(LegacyConsentMarkupComponent)
    const harness = await TestbedHarnessEnvironment.harnessForFixture(legacy, OcxConsentHarness)

    await harness.clickWithdraw()

    expect(await harness.isWithdrawVisible()).toBe(true)
    expect(legacy.componentInstance.clicks).toBe(1)
  })
})
