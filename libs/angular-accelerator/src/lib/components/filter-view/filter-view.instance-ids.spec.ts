import {
  configureFilterView,
  configureFilterViewTestBed,
  filterColumn,
} from './filter-view-spec-support/filter-view-test-setup.spec-setup'
import { expectInstanceScopedIds } from '../../../../testing'

// Split out of filter-view.focus-trigger.spec.ts to keep that legacy file from growing.
/** One column and five filters, so more than the three displayed chips remain for the show-more button. */
const columns = [filterColumn('status')]
const filters = ['a', 'b', 'c', 'd', 'e'].map((value) => ({ columnId: 'status', value }))

/** The chips branch is the only one carrying the show-more button, so the first live instance keeps it. */
const createChipsView = () => configureFilterView({ displayMode: 'chips', columns, filters })

describe('FilterViewComponent instance scoped ids', () => {
  // the arrow keeps vitest from reading the hook as taking a `done` callback: vitest decides on the arity,
  // and `configureFilterViewTestBed` now has its optional `translate` parameter
  beforeEach(async () => await configureFilterViewTestBed())

  it('given two filter views, when the chips branch renders, then each trigger keeps its own suffix', async () => {
    const first = await createChipsView()
    const second = await createChipsView()

    expect(first.host.querySelector('#ocxFilterViewShowMore')?.id).toBe('ocxFilterViewShowMore')
    expect(second.host.querySelector('#ocxFilterViewShowMore-1')?.id).toBe('ocxFilterViewShowMore-1')
    expectInstanceScopedIds([first.host, second.host])
  })

  it('given a filter view, when it renders the button branch, then the manage button is suffixed too', async () => {
    const chips = await createChipsView()
    const buttons = await configureFilterView({ columns, filters })

    expect(buttons.host.querySelector('#ocxFilterViewManage-1')?.id).toBe('ocxFilterViewManage-1')
    expectInstanceScopedIds([chips.host, buttons.host])
  })
})
