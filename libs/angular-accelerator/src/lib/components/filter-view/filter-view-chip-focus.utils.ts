import type { DataTableColumn } from '../../model/data-table-column.model'
import type { Filter } from '../../model/filter.model'
import { nextChipFocusPosition } from '../../utils/filter-focus.utils'

/** What a chip remove click knows: the chip that was clicked and the chips rendered before it. */
export interface ChipRemovalClicked {
  filter: Filter
  renderedChips: Filter[]
}

/** The control a focus move can land on; nothing when the view has no focusable control left. */
export type ChipFocusTarget = HTMLElement | undefined

/** The controls a chip focus move can land on: the remove buttons and the fallbacks behind them. */
export interface ChipFocusControls {
  /** The chips that are rendered now, in the order of their remove buttons. */
  renderedChips: Filter[]
  removeButtons: ReadonlyArray<{ nativeElement: HTMLElement }>
  /** The control that takes the focus when no chip is left: the add chip, else the manage button. */
  fallback: ChipFocusTarget
}

/**
 * The columns the filter view offers now. A filter whose column is missing takes an index in the
 * filter list but renders no chip at all, so it must not be counted as a chip.
 */
export function renderedChips(
  filters: Filter[],
  columns: DataTableColumn[],
  selectDisplayedChips: (filters: Filter[], columns: DataTableColumn[]) => Filter[]
): Filter[] {
  return selectDisplayedChips(filters, columns).filter((filter) =>
    columns.some((column) => column.id === filter.columnId)
  )
}

/**
 * The remove button that takes the focus after a chip was removed. The buttons belong to the chips
 * that are rendered when this runs, not to the ones that were rendered when the click happened, so
 * both lists are compared instead of trusting the position of the click.
 */
export function chipFocusTarget(clicked: ChipRemovalClicked, controls: ChipFocusControls): ChipFocusTarget {
  const position = nextChipFocusPosition<Filter>({
    beforeRemoval: clicked.renderedChips,
    clickedChip: clicked.renderedChips.find((chip) => chip === clicked.filter),
    afterRemoval: controls.renderedChips,
  })
  const button = position === undefined ? undefined : controls.removeButtons[position]
  return button?.nativeElement ?? controls.fallback
}
