import {
  APP_ID,
  THEME_ID,
  addPrimeStyle,
  addStyle,
  appCss,
  attach,
  banner,
  flushMutations,
  resetScopers,
  scoped,
} from './scoper.spec-setup'

const appTag = () => document.querySelector(`style[data-app-primereact-style="${APP_ID}"]`)

describe('attachPrimeReactScoper app style tag', () => {
  const target = document.createElement('div')

  afterEach(() => {
    resetScopers()
    target.remove()
  })

  it('given defaults, when attached, then a CSS style tag for the app is added to the head', () => {
    attach()

    expect(appTag()?.parentElement).toBe(document.head)
    expect(appTag()?.getAttribute('type')).toBe('text/css')
  })

  it('given a target element, when attached, then the app style tag is placed in it', () => {
    document.body.appendChild(target)

    attach({ target })

    expect(appTag()?.parentElement).toBe(target)
  })

  it('given another style name, when a style is copied, then the tag uses that name', () => {
    addPrimeStyle('base', '.a {}')

    attach({ dataPrimereactStyleName: 'remote' })

    expect(appCss(APP_ID, 'remote')).toBe(banner('base') + scoped('.a {}'))
  })
})

describe('attachPrimeReactScoper existing styles', () => {
  afterEach(resetScopers)

  it('given a PrimeReact style and default options, when attached, then a scoped copy is written', () => {
    addPrimeStyle('base', ':root { --x: 1 }')

    attach()

    expect(appCss()).toBe(banner('base') + scoped(':scope { --x: 1 }'))
  })

  it('given a limit selector, when attached, then the copy is limited to it', () => {
    addPrimeStyle('base', '.a {}')

    attach({ scopeLimitSelector: '.stop' })

    expect(appCss()).toBe(banner('base') + '@scope(.root) to (.stop){\n.a {}\n}\n')
  })

  it('given bootstrapping is off, when attached, then an existing style is copied only after it changes', async () => {
    const style = addPrimeStyle('base', '.a {}')
    attach({ bootstrapExisting: false })
    const before = appCss()

    style.textContent = '.b {}'
    await flushMutations()

    expect([before, appCss()]).toEqual(['', banner('base') + scoped('.b {}')])
  })

  it('given an empty PrimeReact style, when attached, then nothing is copied', () => {
    addPrimeStyle('base', '')

    attach()

    expect(appCss()).toBe('')
  })
})

describe('attachPrimeReactScoper new and changed styles', () => {
  afterEach(resetScopers)

  it('given an attached scoper, when a PrimeReact style is added, then it is copied', async () => {
    attach()

    addPrimeStyle('button', '.b {}')
    await flushMutations()

    expect(appCss()).toBe(banner('button') + scoped('.b {}'))
  })

  it('given a style marked only by its element id, when added, then it is copied under that id', async () => {
    attach()

    addStyle({ id: 'primereact_1' }, '.b {}')
    await flushMutations()

    expect(appCss()).toBe(banner('primereact_1') + scoped('.b {}'))
  })

  it('given a PrimeReact style with an empty style id, when added, then it is copied as unknown', async () => {
    attach()

    addPrimeStyle('', '.b {}')
    await flushMutations()

    expect(appCss()).toBe(banner('unknown') + scoped('.b {}'))
  })

  it('given a captured style, when the data of its text node changes, then the copy follows', async () => {
    const style = addPrimeStyle('base', '')
    const text = style.appendChild(document.createTextNode('.a {}'))
    attach()

    text.data = '.changed {}'
    await flushMutations()

    expect(appCss()).toBe(banner('base') + scoped('.changed {}'))
  })

  it('given an unrelated text changes, when a PrimeReact style is added at once, then it is still copied', async () => {
    const text = document.head.appendChild(document.createElement('title')).appendChild(document.createTextNode('a'))
    attach()

    text.data = 'b'
    addPrimeStyle('base', '.a {}')
    await flushMutations()

    expect(appCss()).toBe(banner('base') + scoped('.a {}'))
  })
})

describe('attachPrimeReactScoper disposer', () => {
  afterEach(resetScopers)

  it('given the disposer was called, when a style is added, then the kept app style tag does not change', async () => {
    const dispose = attach()
    attach({ id: 'witness' })

    dispose()
    addPrimeStyle(THEME_ID, '.b {}')
    await flushMutations()

    expect([appTag()?.textContent, appCss('witness')]).toEqual(['', banner(THEME_ID, 'witness') + scoped('.b {}')])
  })
})
