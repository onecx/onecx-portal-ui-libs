import { readFileSync } from 'fs'
import { join } from 'path'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { TranslateService } from '@ngx-translate/core'
import { By } from '@angular/platform-browser'
import { Popover } from '@openng/optimus-ui/popover'
import {
  configureFilterView,
  configureFilterViewTestBed,
  createFilterView,
  filterColumn,
  render,
} from './filter-view-spec-support/filter-view-test-setup'
import { configureFilterViewTestModule } from './filter-view-spec-support/filter-view-test-module'
import type { FilterViewUnderTest } from './filter-view-spec-support/filter-view-test-setup'
import { FilterViewComponent } from './filter-view.component'

/**
 * The manage button opens the filter panel, so it has to behave like the trigger of a popup:
 * one tab stop, the state on the control that is focusable, and a name for the panel it opens.
 */
describe('FilterViewComponent popup trigger semantics', () => {
  let view: FilterViewUnderTest
  let fixture: ComponentFixture<FilterViewComponent>

  const pButton = () => view.host.querySelector('#ocxFilterViewManage') as HTMLElement
  const innerButton = () => pButton().querySelector('button') as HTMLButtonElement
  const popover = () => fixture.debugElement.query(By.directive(Popover)).componentInstance

  beforeEach(async () => {
    view = await createFilterView({ columns: [filterColumn('c1')] })
    fixture = view.fixture
  })

  it('has exactly one tab stop on the manage button: the inner button, not the p-button host', () => {
    expect(pButton().hasAttribute('tabindex')).toBe(false)
    expect(innerButton().tabIndex).toBe(0)
    const tabbables = Array.from(pButton().querySelectorAll('[tabindex],button')).filter(
      (el) => (el as HTMLElement).tabIndex >= 0
    )
    expect(tabbables).toEqual([innerButton()])
  })

  it('puts the popup state attributes on the inner button only, never on the p-button host', () => {
    // aria-describedby is a global attribute added by ocxTooltip and is out of scope here
    const hostAria = pButton()
      .getAttributeNames()
      .filter((n) => n.startsWith('aria-') && n !== 'aria-describedby')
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

  it('includes the visible label in the manage button name (label-content-name-mismatch)', async () => {
    // the pipe runs on the first render, so the real translations load before the fixture is created
    const en = JSON.parse(readFileSync(join(__dirname, '../../../../assets/i18n/en.json'), 'utf-8'))
    TestBed.resetTestingModule()
    await TestBed.configureTestingModule(configureFilterViewTestModule({ en })).compileComponents()
    TestBed.inject(TranslateService).use('en')
    view = await configureFilterView({ columns: [filterColumn('c1')] })
    fixture = view.fixture

    // the badge digit is visible text inside the button, so the visible text and the name must
    // stay token-aligned: the badge carries a leading space and the name lists the count as its
    // own token right after the label, with no parenthetical for axe to strip
    const badge = pButton().querySelector('p-badge')
    expect(badge).not.toBeNull()
    expect(badge!.textContent).toBe(' 0')
    expect(innerButton().textContent).toContain('Filters')
    const ariaLabel = innerButton().getAttribute('aria-label')
    expect(ariaLabel).toContain('Filters: 0 ')
    expect(ariaLabel).not.toContain('(')
    expect(ariaLabel).not.toContain(')')
    expect(ariaLabel).not.toContain('MANAGE_FILTERS_BUTTON')
  })

  it('resets aria-expanded when the popover goes away while open', async () => {
    popover().onShow.emit({})
    fixture.detectChanges()
    expect(innerButton().getAttribute('aria-expanded')).toBe('true')

    fixture.componentRef.setInput('columns', [])
    await render(fixture)

    expect(fixture.componentInstance.panelOpen()).toBe(false)
  })
})

describe('FilterViewComponent uses a unique panel id per instance', () => {
  let first: ComponentFixture<FilterViewComponent>
  let second: ComponentFixture<FilterViewComponent>

  beforeEach(async () => {
    // both instances come from one test module, so they share the service that holds the filters
    await configureFilterViewTestBed()
    first = (await configureFilterView()).fixture
    second = (await configureFilterView()).fixture
  })

  it('does not point one instance panel id at another instance', () => {
    expect(second.componentInstance.panelId).not.toBe(first.componentInstance.panelId)
    expect(first.componentInstance.panelId).toBeTruthy()
  })
})

describe('FilterViewComponent focus when the open panel is destroyed', () => {
  let view: FilterViewUnderTest
  let fixture: ComponentFixture<FilterViewComponent>

  const moreChip = () => view.host.querySelector('#ocxFilterViewShowMore') as HTMLButtonElement
  const addChip = () => view.host.querySelector('#ocxFilterViewAddFilterChip') as HTMLButtonElement
  const manageButton = () => view.host.querySelector('#ocxFilterViewManage button') as HTMLButtonElement

  /** Opens the panel from a trigger that stays rendered, without appending the panel content. */
  function openPanelFrom(trigger: HTMLElement): void {
    const popover = fixture.debugElement.query(By.directive(Popover)).componentInstance
    jest.spyOn(popover, 'toggle').mockImplementation(() => undefined)
    fixture.componentInstance.showPanel({ currentTarget: trigger } as unknown as Event)
    popover.onShow.emit({})
    fixture.detectChanges()
  }

  beforeEach(async () => {
    // only three of the four filters are shown, so the "+N more" chip and the panel are rendered
    view = await createFilterView({
      displayMode: 'chips',
      columns: [filterColumn('c1')],
      filters: ['a', 'b', 'c', 'd'].map((value) => ({ columnId: 'c1', value })),
    })
    fixture = view.fixture
  })

  it('moves focus to the add chip when the panel disappears while it is open', async () => {
    openPanelFrom(moreChip())
    expect(moreChip().getAttribute('aria-expanded')).toBe('true')

    // nothing is hidden anymore, so the more chip and the panel with it are destroyed
    fixture.componentInstance.onResetFilersClick()
    await render(fixture)

    expect(moreChip()).toBeNull()
    expect(document.activeElement).toBe(addChip())
  })

  it('moves focus to the manage button when the panel disappears and no chip is shown anymore', async () => {
    openPanelFrom(moreChip())
    expect(moreChip().getAttribute('aria-expanded')).toBe('true')

    // the host shows the manage button instead of the chips: the more chip, the add chip and the
    // panel with it are destroyed, so only the manage button can take the focus back
    fixture.componentRef.setInput('displayMode', 'button')
    await render(fixture)

    expect(addChip()).toBeNull()
    expect(moreChip()).toBeNull()
    expect(document.activeElement).toBe(manageButton())
  })

  it('does not throw when the panel disappears and no fallback control remains rendered', async () => {
    openPanelFrom(moreChip())
    expect(moreChip().getAttribute('aria-expanded')).toBe('true')

    fixture.componentRef.setInput('filters', undefined)
    await render(fixture)

    expect(addChip()).toBeNull()
    expect(manageButton()).toBeNull()
    expect(fixture.componentInstance.panelOpen()).toBe(false)
  })
})
