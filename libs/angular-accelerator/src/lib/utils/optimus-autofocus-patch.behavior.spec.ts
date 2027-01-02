import { Component, signal } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { AutoFocus } from '@openng/optimus-ui/autofocus'
import { patchOptimusAutoFocus } from './optimus-autofocus-patch.utils'

@Component({
  standalone: true,
  imports: [AutoFocus],
  template: `<button id="target" [pAutoFocus]="autofocus()">{{ label() }}</button><button id="other">other</button>`,
})
class HostComponent {
  autofocus = signal<boolean | undefined>(undefined)
  label = signal('target')
}

const originalHook = AutoFocus.prototype.onAfterContentChecked

async function render(autofocus: boolean | undefined): Promise<ComponentFixture<HostComponent>> {
  const fixture = TestBed.createComponent(HostComponent)
  fixture.componentInstance.autofocus.set(autofocus)
  fixture.detectChanges()
  // Optimus focuses in a timeout.
  await vi.runAllTimersAsync()
  return fixture
}

function element(fixture: ComponentFixture<HostComponent>, id: string): HTMLButtonElement {
  return fixture.nativeElement.querySelector(`#${id}`)
}

describe('patchOptimusAutoFocus', () => {
  let patchedHook: typeof originalHook

  beforeAll(() => {
    patchOptimusAutoFocus()
    patchedHook = AutoFocus.prototype.onAfterContentChecked
  })

  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    AutoFocus.prototype.onAfterContentChecked = patchedHook
  })

  afterAll(() => {
    AutoFocus.prototype.onAfterContentChecked = originalHook
  })

  it('given unset autofocus when rendered then the element has no autofocus attribute and no focus', async () => {
    const fixture = await render(undefined)

    expect(element(fixture, 'target').hasAttribute('autofocus')).toBe(false)
    expect(document.activeElement).not.toBe(element(fixture, 'target'))
  })

  it('given autofocus true when rendered then the element has the attribute and the focus', async () => {
    const fixture = await render(true)

    expect(element(fixture, 'target').getAttribute('autofocus')).toBe('true')
    expect(document.activeElement).toBe(element(fixture, 'target'))
  })

  it('given a set autofocus attribute when autofocus is switched off then the attribute is removed', async () => {
    const fixture = await render(true)

    fixture.componentInstance.autofocus.set(false)
    fixture.detectChanges()

    expect(element(fixture, 'target').hasAttribute('autofocus')).toBe(false)
  })

  it('given a focused autofocus element when the user moved on then later checks keep the focus there', async () => {
    const fixture = await render(true)
    element(fixture, 'other').focus()

    // A changed binding makes Angular run the content checks of the directive again.
    fixture.componentInstance.label.set('changed')
    fixture.detectChanges()
    await vi.runAllTimersAsync()

    expect(document.activeElement).toBe(element(fixture, 'other'))
  })

  it('given a hook wrapped after patching when patched again then the wrapper stays effective', async () => {
    AutoFocus.prototype.onAfterContentChecked = function (this: AutoFocus) {
      patchedHook.call(this)
      this.host.nativeElement.setAttribute('data-wrapped', 'yes')
    }

    patchOptimusAutoFocus()
    const fixture = await render(undefined)

    expect(element(fixture, 'target').getAttribute('data-wrapped')).toBe('yes')
    expect(element(fixture, 'target').hasAttribute('autofocus')).toBe(false)
  })
})
