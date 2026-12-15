import { ComponentFixture, TestBed } from '@angular/core/testing'
import { By } from '@angular/platform-browser'
import { Popover } from '@openng/optimus-ui/popover'
import { FilterViewComponent } from './filter-view.component'
import { settle, setupFilterView, triggerButton } from './filter-view.spec-setup'

describe('FilterViewComponent popup trigger semantics', () => {
  let fixture: ComponentFixture<FilterViewComponent>
  let host: HTMLElement

  beforeEach(async () => {
    fixture = await setupFilterView()
    host = fixture.nativeElement as HTMLElement
  })

  const innerButton = () => triggerButton(fixture)
  const popover = () => fixture.debugElement.query(By.directive(Popover)).componentInstance as Popover

  it('has exactly one tab stop on the manage button: the inner button, not the p-button host', () => {
    const pButton = host.querySelector('#ocxFilterViewManage') as HTMLElement
    expect(pButton).toBeTruthy()
    expect(pButton.hasAttribute('tabindex')).toBe(false)
    expect(innerButton()).toBeTruthy()
    expect(innerButton().tabIndex).toBe(0)
    const tabbables = Array.from(pButton.querySelectorAll('[tabindex],button')).filter(
      (el) => (el as HTMLElement).tabIndex >= 0
    )
    expect(tabbables).toEqual([innerButton()])
  })

  it('puts the popup state attributes on the inner button only, never on the p-button host', () => {
    const pButton = host.querySelector('#ocxFilterViewManage') as HTMLElement
    // aria-describedby is a global attribute added by ocxTooltip and is out of scope here
    const hostAria = pButton.getAttributeNames().filter((n) => n.startsWith('aria-') && n !== 'aria-describedby')
    expect(hostAria).toEqual([])
    expect(innerButton().getAttribute('aria-haspopup')).toBe('dialog')
  })

  it('toggles aria-expanded false/true/false and sets aria-controls only while open', () => {
    expect(innerButton().getAttribute('aria-expanded')).toBe('false')
    expect(innerButton().hasAttribute('aria-controls')).toBe(false)

    popover().onShow.emit({})
    fixture.detectChanges()
    expect(innerButton().getAttribute('aria-expanded')).toBe('true')
    expect(innerButton().getAttribute('aria-controls')).toBe(fixture.componentInstance.panelId)

    popover().onHide.emit({})
    fixture.detectChanges()
    expect(innerButton().getAttribute('aria-expanded')).toBe('false')
    expect(innerButton().hasAttribute('aria-controls')).toBe(false)
  })

  it('gives the p-popover an accessible name from the panel title', () => {
    expect(popover().ariaLabel).toBe('OCX_FILTER_VIEW.PANEL_TITLE')
  })

  it('uses a unique panel id per instance', () => {
    const other = TestBed.createComponent(FilterViewComponent)
    expect(other.componentInstance.panelId).not.toBe(fixture.componentInstance.panelId)
  })

  it('resets aria-expanded when the popover goes away while open', async () => {
    popover().onShow.emit({})
    fixture.detectChanges()
    expect(innerButton().getAttribute('aria-expanded')).toBe('true')

    fixture.componentRef.setInput('columns', [])
    await settle(fixture)
    expect(fixture.componentInstance.panelOpen()).toBe(false)
  })
})
