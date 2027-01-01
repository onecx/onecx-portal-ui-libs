import {
  APP_ID,
  addPrimeStyle,
  addStyle,
  appCss,
  attach,
  banner,
  flushMutations,
  resetScopers,
  scoped,
} from './scoper.spec-setup'

const wrapped = '@scope([data-style-id="other|other"]) { .a {} }'

describe('attachPrimeReactScoper source styles', () => {
  afterEach(resetScopers)

  it('given source scoping is off, when attached, then the PrimeReact style stays unchanged', () => {
    const style = addPrimeStyle('base', '.a {}')

    attach()

    expect(style.textContent).toBe('.a {}')
  })

  it('given source scoping is on, when attached, then the PrimeReact style is scoped and marked', () => {
    const style = addPrimeStyle('base', '.a {}')

    attach({ scopePrimeReactSourceStyles: true })

    expect(style.textContent).toBe(scoped('.a {}'))
    expect(style.dataset.appPrimeScoped).toBe('true')
  })

  it('given append mode and source scoping, when the rewrite is observed, then no further copy is added', async () => {
    addPrimeStyle('base', '.a {}')

    attach({ mode: 'append', scopePrimeReactSourceStyles: true })
    await flushMutations()

    expect(appCss()).toBe(banner('base') + scoped('.a {}'))
  })

  it('given an already scoped PrimeReact style, when source scoping is on, then it is not rewritten', async () => {
    const style = addPrimeStyle('base', wrapped)

    attach({ scopePrimeReactSourceStyles: true })
    await flushMutations()

    expect([style.textContent, style.dataset.appPrimeScoped]).toEqual([wrapped, undefined])
  })

  it('given an already scoped PrimeReact style, when copied, then it keeps its scope', () => {
    addPrimeStyle('base', wrapped)

    attach()

    expect(appCss()).toBe(banner('base') + wrapped)
  })

  it('given an empty PrimeReact style, when source scoping is on, then it stays empty', () => {
    const style = addPrimeStyle('base', '')

    attach({ scopePrimeReactSourceStyles: true })

    expect(style.textContent).toBe('')
  })

  it('given a theme style, when source scoping is on, then the theme style stays unchanged', () => {
    const style = addStyle({ 'data-app-styles': APP_ID }, '.a {}')

    attach({ scopePrimeReactSourceStyles: true })

    expect(style.textContent).toBe('.a {}')
  })
})
