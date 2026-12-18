import { TestBed } from '@angular/core/testing'
import { FilterViewComponent } from './filter-view.component'
import { configureFilterViewTestBed } from './filter-view-spec-support/filter-view-test-setup'

// Split out of this file to keep that legacy file from growing.
describe('FilterViewComponent focusTrigger', () => {
  let component: FilterViewComponent

  /** Spy on the manage button's inner focus without touching the private view query. */
  const stubManageButton = (): jest.Mock => {
    const manageFocus = jest.fn()
    ;(component as any).manageButton = () => ({ el: { nativeElement: { firstChild: { focus: manageFocus } } } })
    return manageFocus
  }

  const focusWithTrigger = (id: string): jest.Mock => {
    const focusSpy = jest.fn()
    component.trigger.set({ id, focus: focusSpy } as any)
    component.focusTrigger()
    return focusSpy
  }

  beforeEach(async () => {
    await configureFilterViewTestBed()
    component = TestBed.createComponent(FilterViewComponent).componentInstance
  })

  it('should focus trigger when trigger id is the base show-more id (first instance)', () => {
    const manageFocus = stubManageButton()

    const focusSpy = focusWithTrigger('ocxFilterViewShowMore')

    expect(focusSpy).toHaveBeenCalled()
    expect(manageFocus).not.toHaveBeenCalled()
  })

  it('should focus the show-more trigger when its id carries the instance suffix', () => {
    // A second live filter-view instance gets a suffixed show-more id, so focusTrigger must compare
    // against the suffixed id instead of the unsuffixed literal.
    const suffixed = TestBed.createComponent(FilterViewComponent).componentInstance
    // this fixture must be a later instance (the first live instance gets an empty suffix)
    expect(suffixed.idSuffix).not.toBe('')
    component = suffixed
    const manageFocus = stubManageButton()

    const focusSpy = focusWithTrigger(`ocxFilterViewShowMore${suffixed.idSuffix}`)

    expect(focusSpy).toHaveBeenCalled()
    expect(manageFocus).not.toHaveBeenCalled()
  })

  it('should focus the manage button when the trigger id is foreign (not this show-more button)', () => {
    const manageFocus = stubManageButton()

    // e.g. the un-suffixed id in an instance that actually rendered the suffixed one, or any other element
    const focusSpy = focusWithTrigger('someOtherButton')

    expect(focusSpy).not.toHaveBeenCalled()
    expect(manageFocus).toHaveBeenCalled()
  })
})
