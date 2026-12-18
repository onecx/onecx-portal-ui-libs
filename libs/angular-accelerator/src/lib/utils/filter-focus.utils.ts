/**
 * Where the keyboard focus goes in the filter view: after a chip remove button was clicked and that
 * button is gone, and when the open panel is destroyed instead of closed.
 *
 * The position of the clicked chip cannot name the target: one click removes every filter that
 * holds the clicked value, so more than one chip goes away, and a filter whose column is not found
 * renders no chip at all. Both make the clicked position name a different chip than the one that
 * was removed, so the target is derived from the chips that are still rendered.
 */
export interface ChipRemovalFocus<TChip> {
  /** The chips the remove buttons belonged to, in the order the buttons appeared. */
  beforeRemoval: TChip[]
  /** The chip whose remove button was clicked; undefined when it is not among the rendered ones. */
  clickedChip: TChip | undefined
  /** The chips whose remove buttons are rendered after the removal, in the order they appear. */
  afterRemoval: TChip[]
}

/**
 * The position the focus moves to among the remove buttons that are rendered after the removal: the
 * button of the chip that follows the clicked one, else the one before it. Undefined when no chip
 * is left at all; the caller then moves the focus to a control outside the chips.
 *
 * The clicked chip is looked up by identity, because the same value can be filtered on two columns
 * and those filters are equal in every field.
 */
export function nextChipFocusPosition<TChip>(context: ChipRemovalFocus<TChip>): number | undefined {
  const clickedIndex = context.clickedChip === undefined ? -1 : context.beforeRemoval.indexOf(context.clickedChip)
  // a filter whose column is missing takes an index in the filter list but renders no chip, so the
  // last position is the fallback; the removal takes away everything at and after it
  return focusPosition(context.afterRemoval, clickedIndex < 0 ? context.beforeRemoval.length : clickedIndex)
}

/** The position among the remaining chips that takes over the clicked one, if any chip is left. */
function focusPosition(remaining: unknown[], position: number): number | undefined {
  if (remaining.length === 0) return undefined
  return position < remaining.length ? position : remaining.length - 1
}

/** What the filter view knows about the trigger of its panel and about the controls beside it. */
export interface PanelTriggerFocusContext<TTrigger> {
  /** The control that opened the panel; it is gone together with the panel. */
  trigger: TTrigger | undefined
  /** Whether the trigger control is still rendered. */
  triggerStillRendered: boolean
  /** The add filter chip, rendered in the chip display mode. */
  addChip: unknown
  /** The manage button, rendered instead of the chips below desktop size. */
  manageButton: unknown
}

/**
 * The control that keeps the keyboard focus when the open panel is destroyed instead of closed.
 *
 * A panel that is removed from the template (the host switches to the manage button, or the last
 * filter is removed so the "+N more" chip goes away) never reports that it closed, so nothing
 * moves the focus back and it lands on the document body. The trigger is gone with the panel, so a
 * control that is still rendered takes the focus instead: the trigger itself when it survived,
 * else the add filter chip, else the manage button.
 */
export function focusTargetAfterPanelDestroyed<TTrigger>(context: PanelTriggerFocusContext<TTrigger>): unknown {
  if (context.triggerStillRendered) {
    return context.trigger
  }
  return context.addChip ?? context.manageButton
}
