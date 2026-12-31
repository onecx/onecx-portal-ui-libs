import type { Mock } from 'vitest'
import { FilterViewComponent } from './filter-view.component'
import {
  configureFilterView,
  configureFilterViewTestBed,
  filterColumn,
} from './filter-view-spec-support/filter-view-test-setup.spec-setup'

// Split out of this file to keep that legacy file from growing.
/** One column and five filters, so more than the three displayed chips remain for the show-more button. */
const columns = [filterColumn('status')]
const filters = ['a', 'b', 'c', 'd', 'e'].map((value) => ({ columnId: 'status', value }))

describe('FilterViewComponent focusTrigger', () => {
  let component: FilterViewComponent

  /** Spy on the manage button's inner focus without touching the private view query. */
  const stubManageButton = (): Mock => {
    const manageFocus = vi.fn()
    ;(component as any).manageButton = () => ({ el: { nativeElement: { firstChild: { focus: manageFocus } } } })
    return manageFocus
  }

  const focusWithTrigger = (id: string): Mock => {
    const focusSpy = vi.fn()
    component.trigger.set({ id, focus: focusSpy } as any)
    component.focusTrigger()
    return focusSpy
  }

  // Rendered like the other filter view specs, so this instance is the first live one of its scope
  // and keeps the unsuffixed trigger id the first test compares against.
  beforeEach(async () => {
    await configureFilterViewTestBed()
    component = (await configureFilterView({ columns, filters })).fixture.componentInstance
  })

  it('should focus trigger when trigger id is the base show-more id (first instance)', () => {
    const manageFocus = stubManageButton()

    const focusSpy = focusWithTrigger('ocxFilterViewShowMore')

    expect(focusSpy).toHaveBeenCalled()
    expect(manageFocus).not.toHaveBeenCalled()
  })

  it('should focus the show-more trigger when its id carries the instance suffix', async () => {
    // A second live filter-view instance gets a suffixed show-more id, so focusTrigger must compare
    // against the suffixed id instead of the unsuffixed literal.
    const suffixedView = await configureFilterView({ displayMode: 'chips', columns, filters })
    const suffixed = suffixedView.fixture.componentInstance
    // this instance is the second live one, so the chips branch renders its trigger suffixed
    expect(suffixedView.host.querySelector('#ocxFilterViewShowMore-1')).not.toBeNull()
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
