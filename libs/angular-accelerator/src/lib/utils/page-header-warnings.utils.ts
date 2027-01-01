import { createLogger } from './logger.utils'

const logger = createLogger('PageHeaderComponent')

/** Warns that an object detail action button of the page header has no accessible name of its own. */
export function warnMissingActionItemLabel(label: string): void {
  logger.warn(
    `ocx-page-header: object detail "${label}" has an action button without actionItemAriaLabelKey, actionItemAriaLabel or actionItemTooltipKey. Falling back to the detail label.`
  )
}
