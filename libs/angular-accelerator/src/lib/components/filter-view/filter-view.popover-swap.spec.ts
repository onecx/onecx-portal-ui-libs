import { ComponentFixture } from '@angular/core/testing'
import { FilterViewComponent } from './filter-view.component'
import {
  createUnrenderedFilterView,
  panelCountOf,
  panelOf,
  settle,
  setupFilterView,
  triggerButton,
} from './filter-view.spec-setup'

// Review of #1903 (finding_826d3c2a06cdf0127388): the sibling spec drove the popover by emitting
// onShow/onHide by hand. These specs open and close the real popover through the trigger click so
// the binding is confirmed against the component that is actually rendered.

// Separate suite: it must not share the outer describe's beforeEach, which already instantiates its
// own TestBed/fixture — creating a second, unrendered fixture after that would re-configure an
// already-instantiated TestBed and throw.
describe('FilterViewComponent popover instance swap - before first render', () => {
  it('reports no panel before the view has rendered it', async () => {
    const unrendered = await createUnrenderedFilterView()

    expect(panelOf(unrendered)).toBeUndefined()
  })
})

describe('FilterViewComponent popover instance swap', () => {
  let fixture: ComponentFixture<FilterViewComponent>

  beforeEach(async () => {
    fixture = await setupFilterView()
  })

  const innerButton = () => triggerButton(fixture)
  const panel = () => panelOf(fixture)
  const openThroughTrigger = async () => {
    innerButton().click()
    await settle(fixture)
  }

  it('opens through the real trigger click, without emitting onShow by hand', async () => {
    expect(panelCountOf(fixture)).toBe(1)
    expect(innerButton().getAttribute('aria-expanded')).toBe('false')

    await openThroughTrigger()

    expect(panel()).toBeTruthy()
    expect(fixture.componentInstance.panelOpen()).toBe(true)
    expect(innerButton().getAttribute('aria-expanded')).toBe('true')
    expect(innerButton().getAttribute('aria-controls')).toBe(fixture.componentInstance.panelId)
  })

  it('closes through the trigger click and reopens on the same panel instance', async () => {
    await openThroughTrigger()
    const instance = panel()
    expect(innerButton().getAttribute('aria-expanded')).toBe('true')

    innerButton().click()
    await settle(fixture)

    expect(innerButton().getAttribute('aria-expanded')).toBe('false')
    expect(innerButton().hasAttribute('aria-controls')).toBe(false)

    await openThroughTrigger()

    expect(panel()).toBe(instance)
    expect(innerButton().getAttribute('aria-expanded')).toBe('true')
    expect(innerButton().getAttribute('aria-controls')).toBe(fixture.componentInstance.panelId)
  })

  it('keeps the trigger expanded while the panel stays and the templates change', async () => {
    await openThroughTrigger()
    const instance = panel()

    fixture.componentRef.setInput('templates', [{ getType: () => 'filterViewNoSelection' }])
    await settle(fixture)

    expect(panel()).toBe(instance)
    expect(innerButton().getAttribute('aria-expanded')).toBe('true')
    expect(innerButton().getAttribute('aria-controls')).toBe(fixture.componentInstance.panelId)
  })
})
