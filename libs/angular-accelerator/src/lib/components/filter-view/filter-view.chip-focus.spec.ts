import { ComponentFixture } from '@angular/core/testing'
import {
  createFilterView,
  filterColumn,
  render,
  show,
} from './filter-view-spec-support/filter-view-test-setup.spec-setup'
import type { FilterViewUnderTest } from './filter-view-spec-support/filter-view-test-setup.spec-setup'
import { FilterViewComponent } from './filter-view.component'
import type { DataTableColumn } from '../../model/data-table-column.model'
import type { Filter } from '../../model/filter.model'

/**
 * A chip whose remove button was clicked is gone afterwards, so the focus has to move to a control
 * that is still rendered. The position the chip had cannot name that control: one click removes
 * every filter that holds the clicked value, and a filter without a column renders no chip at all.
 */
/** The hidden text that prefixes every chip remove button, named once for the assertions below. */
const REMOVE_FILTER = 'OCX_FILTER_VIEW.TABLE.REMOVE_FILTER_ARIA_LABEL'

/** A chip named the way its remove button names it: the hidden "Remove filter" text plus the text. */
const named = (label: string) => `${REMOVE_FILTER} ${label}`

/** Two columns, one of them filtering for a value the other column filters for as well. */
const twoChipsSharingAValue: DataTableColumn[] = [filterColumn('status'), filterColumn('owner')]

/** One column, which filters for the values below. */
const oneChipColumn: DataTableColumn[] = [filterColumn('status')]

/** The first two of these share a value across columns, so one click removes two chips. */
const sharedAndUnique: Filter[] = [
  { columnId: 'owner', value: 'unique' },
  { columnId: 'status', value: 'shared' },
  { columnId: 'owner', value: 'shared' },
]

/** The last two render a chip; the first has a column that does not exist and so renders none. */
const twoChipsAndAColumnThatIsGone: Filter[] = [
  { columnId: 'missing', value: 'no-chip' },
  { columnId: 'status', value: 'b' },
  { columnId: 'status', value: 'a' },
]

/** The accessible name of a remove button: the hidden "Remove filter" text plus the chip's text. */
function accessibleNameOf(host: HTMLElement, button: HTMLButtonElement): string {
  return (button.getAttribute('aria-labelledby') ?? '')
    .split(' ')
    .map((id) => host.ownerDocument.getElementById(id)?.textContent?.trim() ?? '')
    .join(' ')
    .trim()
}

describe('FilterViewComponent focus after a chip is removed', () => {
  let view: FilterViewUnderTest
  let fixture: ComponentFixture<FilterViewComponent>
  const removeButtons = () => Array.from(view.host.querySelectorAll<HTMLButtonElement>('.ocx-filter-view-chip-remove'))
  const names = () => removeButtons().map((button) => accessibleNameOf(view.host, button))

  const clickRemove = async (index: number) => {
    const button = removeButtons()[index]
    button.focus()
    button.click()
    await render(fixture)
  }

  beforeEach(async () => {
    view = await createFilterView({ displayMode: 'chips' })
    fixture = view.fixture
  })

  it('moves focus to a remove button that is still rendered when one click removes two chips', async () => {
    await show(fixture, twoChipsSharingAValue, sharedAndUnique)
    // the last three filters are shown as chips, in reverse order; the first two share a value
    expect(names()).toEqual(['OWNER: shared', 'STATUS: shared', 'OWNER: unique'].map(named))

    // one click removes the chip of every column that holds that value, so both clicked chips go
    await clickRemove(0)

    expect(fixture.componentInstance.stateService.filters()).toHaveLength(1)
    expect(removeButtons()).toHaveLength(1)
    expect(document.activeElement).toBe(removeButtons()[0])
  })

  it('moves focus to a remove button that is still rendered when a filter has no column', async () => {
    await show(fixture, oneChipColumn, twoChipsAndAColumnThatIsGone)
    // the filter without a column takes an index in the filter list but renders no chip
    expect(removeButtons()).toHaveLength(2)

    // the chip that is clicked is not the last one, so a target derived from the clicked index
    // would name a remove button that is not rendered anymore
    await clickRemove(1)

    expect(removeButtons()).toHaveLength(1)
    expect(names()).toEqual(['STATUS: a'].map(named))
    expect(document.activeElement).toBe(removeButtons()[0])
  })
})
