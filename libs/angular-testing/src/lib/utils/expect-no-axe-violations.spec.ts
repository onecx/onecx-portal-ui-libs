import { expectNoAxeViolations } from './expect-no-axe-violations'

describe('expectNoAxeViolations', () => {
  let container: HTMLElement

  beforeEach(() => {
    container = document.createElement('div')
    document.body.appendChild(container)
  })

  afterEach(() => container.remove())

  it('passes for accessible markup', async () => {
    container.innerHTML = '<button type="button">Save</button>'
    await expectNoAxeViolations(container)
  })

  it('fails for a button without an accessible name', async () => {
    container.innerHTML = '<button type="button"></button>'
    await expect(expectNoAxeViolations(container)).rejects.toThrow(/button-name/)
  })

  it('ignores rules on the allow-list', async () => {
    container.innerHTML = '<button type="button"></button>'
    await expectNoAxeViolations(container, { allow: ['button-name'] })
  })

  it('still fails for other rules when one rule is allowed', async () => {
    container.innerHTML = '<button type="button"></button><input type="text" />'
    await expect(expectNoAxeViolations(container, { allow: ['button-name'] })).rejects.toThrow(/label/)
  })

  it('fails when an allow-list entry is stale', async () => {
    container.innerHTML = '<button type="button">Save</button>'
    await expect(expectNoAxeViolations(container, { allow: ['button-name'] })).rejects.toThrow(/no longer produce/)
  })

  it('formats structured node targets in the violation message', async () => {
    vi.resetModules()
    vi.doMock('axe-core', () => ({
      run: vi.fn().mockResolvedValue({
        violations: [
          {
            id: 'fake-rule',
            help: 'Fake help',
            helpUrl: 'https://example.com',
            impact: 'critical',
            nodes: [{ html: '<div data-x="1"></div>', target: [['#root', 'div[data-x="1"]'], 'main'] }],
          },
        ],
      }),
    }))
    try {
      const { expectNoAxeViolations: loadWithMockedAxe } = await import('./expect-no-axe-violations')
      await expect(loadWithMockedAxe(container)).rejects.toThrow(
        /\[fake-rule\] Fake help \(critical\)[\s\S]*#root.*main/
      )
    } finally {
      // Cleanup must also run when the assertion fails, so the mock cannot leak into later tests.
      vi.doUnmock('axe-core')
      vi.resetModules()
    }
  })

  it('only runs the rules passed via the rules option', async () => {
    container.innerHTML = '<button type="button"></button><input type="text" />'
    await expect(expectNoAxeViolations(container, { rules: ['label'] })).rejects.toThrow(/\[label\]/)
    await expectNoAxeViolations(container, { rules: ['heading-order'] })
  })

  it('fails with a descriptive error when axe-core cannot be loaded', async () => {
    vi.resetModules()
    vi.doMock('axe-core', () => {
      throw new Error('Cannot find module "axe-core"')
    })
    try {
      const { expectNoAxeViolations: loadWithoutAxe } = await import('./expect-no-axe-violations')
      await expect(loadWithoutAxe(document.createElement('div'))).rejects.toThrow(/Could not load axe-core/)
    } finally {
      // Cleanup must also run when the assertion fails, so the mock cannot leak into later tests.
      vi.doUnmock('axe-core')
      vi.resetModules()
    }
  })

  it('does not load axe-core until the helper is called', async () => {
    vi.resetModules()
    let loaded = false
    vi.doMock('axe-core', () => {
      loaded = true
      return {}
    })
    await import('./expect-no-axe-violations')
    expect(loaded).toBe(false)
    vi.doUnmock('axe-core')
    vi.resetModules()
  })
})
