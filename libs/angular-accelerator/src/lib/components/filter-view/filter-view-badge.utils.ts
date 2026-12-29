/**
 * The count the manage button badge shows, as `p-button` takes it.
 *
 * `p-button` types `badge` as a string, so the count cannot be bound directly. It is empty while
 * nothing is filtered: the button guards the badge with a truthiness check, so an empty string
 * renders no badge and the name does not carry a stray count.
 *
 * The value carries no surrounding whitespace. `p-badge` draws a single character as a round
 * `p-badge-circle`, which drops the badge padding, so a space would show up as visible slack
 * rather than as the separation it is meant to be. axe strips whitespace before comparing anyway.
 */
export function filterCountBadge(count: number): string {
  return count > 0 ? String(count) : ''
}
