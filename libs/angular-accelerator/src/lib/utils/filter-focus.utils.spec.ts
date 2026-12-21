import { focusTargetAfterPanelDestroyed, nextChipFocusPosition } from './filter-focus.utils'

const a = { id: 'a' }
const b = { id: 'b' }
const c = { id: 'c' }

const context = (overrides: Partial<Parameters<typeof nextChipFocusPosition>[0]> = {}) => ({
  beforeRemoval: [a, b, c],
  clickedChip: b,
  afterRemoval: [a, c],
  ...overrides,
})

describe('nextChipFocusPosition', () => {
  it('should take the position of the chip that follows the clicked one', () => {
    // the clicked chip is gone, so the chip that now stands at its position is the next one
    expect(nextChipFocusPosition(context({ clickedChip: a, afterRemoval: [b, c] }))).toBe(0)
    expect(nextChipFocusPosition(context({ clickedChip: b, afterRemoval: [a, c] }))).toBe(1)
  })

  it('should clamp to the last remaining chip when the clicked one was the last', () => {
    expect(nextChipFocusPosition(context({ clickedChip: c, afterRemoval: [a, b] }))).toBe(1)
  })

  it('should clamp to the last remaining chip when one click removed two chips', () => {
    // the click took away the chip at position 0 as well, so only the last chip is left
    // while the clicked position is 1
    expect(nextChipFocusPosition(context({ afterRemoval: [c] }))).toBe(0)
  })

  it('should return undefined when no chip is left', () => {
    // the caller then moves the focus to a control outside the chips itself
    expect(nextChipFocusPosition(context({ afterRemoval: [] }))).toBeUndefined()
  })

  it('should continue from the last position when the clicked chip renders no chip', () => {
    // a filter without a column takes an index in the filter list but renders no chip
    const beforeRemoval = [a, b]
    expect(
      nextChipFocusPosition({
        beforeRemoval,
        clickedChip: { id: 'no-column' },
        afterRemoval: beforeRemoval.slice(0, 1),
      })
    ).toBe(0)
  })
})

describe('focusTargetAfterPanelDestroyed', () => {
  const trigger = { id: 'trigger' }
  const addChip = { id: 'addChip' }
  const manageButton = { id: 'manageButton' }

  const context = (overrides: Partial<Parameters<typeof focusTargetAfterPanelDestroyed>[0]> = {}) => ({
    trigger,
    triggerStillRendered: true,
    addChip,
    manageButton,
    ...overrides,
  })

  it('should keep the focus on the trigger when it is still rendered', () => {
    expect(focusTargetAfterPanelDestroyed(context())).toBe(trigger)
  })

  it('should move the focus to the add chip when the trigger is gone with the panel', () => {
    expect(focusTargetAfterPanelDestroyed(context({ triggerStillRendered: false }))).toBe(addChip)
  })

  it('should move the focus to the manage button when no add chip is rendered', () => {
    expect(focusTargetAfterPanelDestroyed(context({ triggerStillRendered: false, addChip: undefined }))).toBe(
      manageButton
    )
  })

  it('should return undefined when no control is left to take the focus', () => {
    expect(
      focusTargetAfterPanelDestroyed(
        context({ trigger: undefined, triggerStillRendered: false, addChip: undefined, manageButton: undefined })
      )
    ).toBeUndefined()
  })
})
