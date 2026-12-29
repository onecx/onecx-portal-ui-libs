/**
 * Shared assertions for the overflow-menu trigger specs: they resolve `aria-controls` against the
 * live document so the spec fails when the binding names anything but the popup that really opens.
 */
export function expectMenuPopupClosed(host: HTMLButtonElement) {
  expect(host.getAttribute('aria-haspopup')).toBe('menu')
  expect(host.getAttribute('aria-expanded')).toBe('false')
  expect(host.getAttribute('aria-controls')).toBeNull()
  expect(document.querySelector('.p-menu-overlay[role="menu"]')).toBeNull()
}

export function expectMenuPopupOpen(host: HTMLButtonElement) {
  const popup = document.getElementById(host.getAttribute('aria-controls')!)
  expect(popup).toBeTruthy()
  expect(popup!.classList.contains('p-menu-overlay')).toBe(true)
  expect(popup!.querySelectorAll('[role="menuitem"]').length).toBe(1)
  expect(popup).not.toBe(host)
}
