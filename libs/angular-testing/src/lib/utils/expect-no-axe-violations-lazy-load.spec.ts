import { expectNoAxeViolations } from './expect-no-axe-violations'

/**
 * The lazy-load guard needs its own spec file: importing `@onecx/angular-testing` must not pull
 * axe-core into the module graph, and this file checks that before any test calls the helper
 * (an earlier call in another spec file would already have loaded axe-core into the registry).
 */
describe('expectNoAxeViolations lazy axe-core load', () => {
  let container: HTMLElement

  beforeEach(() => {
    container = document.createElement('div')
    document.body.appendChild(container)
  })

  afterEach(() => container.remove())

  it('does not load axe-core when the helper module is imported', () => {
    expect(require.cache[require.resolve('axe-core')]).toBeUndefined()
  })

  it('loads axe-core when the helper runs', async () => {
    container.innerHTML = '<button type="button">Save</button>'
    await expectNoAxeViolations(container)

    expect(require.cache[require.resolve('axe-core')]).toBeDefined()
  })
})
