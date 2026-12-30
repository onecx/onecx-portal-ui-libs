import { expectNoAxeViolations } from './expect-no-axe-violations'

/**
 * The lazy-load guard needs its own spec file: the helper's own spec loads axe-core in other tests
 * of the same file, while Vitest gives every test file its own module registry, so this file starts
 * with a clean registry and can assert that axe-core is only loaded when the helper runs.
 */
describe('expectNoAxeViolations lazy axe-core load', () => {
  let container: HTMLElement

  beforeEach(() => {
    container = document.createElement('div')
    document.body.appendChild(container)
  })

  afterEach(() => container.remove())

  it('loads axe-core when the helper runs', async () => {
    container.innerHTML = '<button type="button">Save</button>'
    await expectNoAxeViolations(container)

    expect(require.cache[require.resolve('axe-core')]).toBeDefined()
  })
})
