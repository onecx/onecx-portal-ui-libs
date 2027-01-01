import {
  addPrimeStyle,
  addStyle,
  appCss,
  attach,
  banner,
  flushMutations,
  resetScopers,
  scoped,
} from './scoper.spec-setup'

describe('attachPrimeReactScoper mode', () => {
  afterEach(resetScopers)

  it('given the default mode, when a style id changes, then one copy with the newest CSS remains', async () => {
    const style = addPrimeStyle('base', '.a {}')
    attach()

    style.textContent = '.b {}'
    await flushMutations()

    expect(appCss()).toBe(banner('base') + scoped('.b {}'))
  })

  it('given append mode, when a style id changes, then both copies are kept in order', async () => {
    const style = addPrimeStyle('base', '.a {}')
    attach({ mode: 'append' })

    style.textContent = '.b {}'
    await flushMutations()

    expect(appCss()).toBe(banner('base') + scoped('.a {}') + banner('base') + scoped('.b {}'))
  })

  it('given append mode, when only comments and whitespace change, then no further copy is added', async () => {
    const style = addPrimeStyle('base', '.a {}')
    attach({ mode: 'append' })

    style.textContent = '/* note */  .a   {}'
    await flushMutations()

    expect(appCss()).toBe(banner('base') + scoped('.a {}'))
  })

  it('given normalizing is off, when only whitespace changes, then a further copy is added', async () => {
    const style = addPrimeStyle('base', '.a {}')
    attach({ mode: 'append', normalizeBeforeHash: false })

    style.textContent = '.a  {}'
    await flushMutations()

    expect(appCss()).toBe(banner('base') + scoped('.a {}') + banner('base') + scoped('.a  {}'))
  })
})

describe('attachPrimeReactScoper capture limits', () => {
  afterEach(resetScopers)

  it.each([
    [1000, banner('base') + scoped('.a {}')],
    [1001, ''],
  ])('given a window of 1000 ms, when a style arrives after %i ms, then the copy is %j', async (age, expected) => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(5000)
    attach({ captureWindowMs: 1000 })
    now.mockReturnValue(5000 + age)

    addPrimeStyle('base', '.a {}')
    await flushMutations()

    expect(appCss()).toBe(expected)
  })

  it('given freezing after the first update, when a second style is added, then only the first is copied', async () => {
    attach({ freezeAfterFirstUpdate: true })
    attach({ id: 'witness' })
    addPrimeStyle('base', '.a {}')
    await flushMutations()

    addPrimeStyle('global', '.b {}')
    await flushMutations()

    expect(appCss()).toBe(banner('base') + scoped('.a {}'))
    expect(appCss('witness')).toContain('primereact:global')
  })

  it('given captured ids are locked, when a captured style changes, then the copy stays', async () => {
    const style = addPrimeStyle('base', '.a {}')
    attach({ blockFurtherUpdatesForCapturedIds: true })

    style.textContent = '.b {}'
    await flushMutations()

    expect(appCss()).toBe(banner('base') + scoped('.a {}'))
  })
})

describe('attachPrimeReactScoper filter', () => {
  afterEach(resetScopers)

  it('given a prefix filter, when a style without the prefix is added, then it is not copied', () => {
    addPrimeStyle('button', '.a { color: var(--other-x); }')

    attach({ prefixFilter: 'app' })

    expect(appCss()).toBe('')
  })

  it('given a prefix filter, when a style with the prefix is added, then it is copied', () => {
    addPrimeStyle('button', '.a { color: var(--app-x); }')

    attach({ prefixFilter: 'app' })

    expect(appCss()).toContain('primereact:button')
  })

  it.each(['base', 'global', 'common'])(
    'given a prefix filter, when the %s style lacks it, then it is copied',
    (id) => {
      addPrimeStyle(id, '.a {}')

      attach({ prefixFilter: 'app' })

      expect(appCss()).toBe(banner(id) + scoped('.a {}'))
    }
  )

  it('given own always included ids, when such a style lacks the prefix, then it is copied', () => {
    addStyle({ 'data-primereact-style-id': 'button' }, '.a {}')

    attach({ prefixFilter: 'app', alwaysIncludeStyleIds: ['button'] })

    expect(appCss()).toBe(banner('button') + scoped('.a {}'))
  })
})
