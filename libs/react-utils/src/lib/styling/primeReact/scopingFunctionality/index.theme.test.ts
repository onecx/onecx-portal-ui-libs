import {
  APP_ID,
  THEME_ID,
  addStyle,
  appCss,
  attach,
  banner,
  flushMutations,
  resetScopers,
  scoped,
} from './scoper.spec-setup'

const foreign = (css: string) => `@scope([data-style-id="other|other"]) { ${css} }`
const own = (css: string) => `@scope([data-style-id="${APP_ID}"]) { ${css} }`

describe('attachPrimeReactScoper existing theme styles', () => {
  afterEach(resetScopers)

  it.each([APP_ID, THEME_ID])('given a theme style of %s, when attached, then its scope is set to the app', (owner) => {
    addStyle({ 'data-app-styles': owner }, foreign('.a {}') + foreign('.b {}'))

    attach()

    expect(appCss()).toBe(banner(owner) + own('.a {}') + own('.b {}'))
  })

  it('given a style whose id starts with the product prefix, when attached, then it is copied', () => {
    addStyle({ id: `${THEME_ID}-theme` }, foreign('.a {}'))

    attach()

    expect(appCss()).toBe(banner(`${THEME_ID}-theme`) + own('.a {}'))
  })

  it('given a theme style without @scope, when attached, then it is scoped', () => {
    addStyle({ 'data-app-styles': APP_ID }, '.a {}')

    attach()

    expect(appCss()).toBe(banner(APP_ID) + scoped('.a {}'))
  })

  it('given a theme style of another app, when attached, then it is not copied', () => {
    addStyle({ 'data-app-styles': 'other|other' }, foreign('.a {}'))

    attach()

    expect(appCss()).toBe('')
  })

  it('given an empty product name, when attached, then the theme style of the app id is copied', () => {
    addStyle({ 'data-app-styles': APP_ID }, '.a {}')

    attach({ productName: '' })

    expect(appCss()).toBe(banner(APP_ID) + scoped('.a {}'))
  })

  it('given an empty product name, when a style has an empty app attribute, then it is not copied', () => {
    addStyle({ 'data-app-styles': '' }, '.a {}')

    attach({ productName: '' })

    expect(appCss()).toBe('')
  })
})

describe('attachPrimeReactScoper changed theme styles', () => {
  afterEach(resetScopers)

  const changeAfterAttach = async (attributes: Record<string, string>, productName = 'product') => {
    const style = addStyle(attributes, '')
    attach({ bootstrapExisting: false, productName })
    style.textContent = foreign('.a {}')
    await flushMutations()
  }

  it.each([APP_ID, THEME_ID])('given a theme style of %s, when its text changes, then it is copied', async (owner) => {
    await changeAfterAttach({ 'data-app-styles': owner })

    expect(appCss()).toBe(banner(owner) + own('.a {}'))
  })

  it('given a style whose id starts with the product prefix, when its text changes, then it is copied', async () => {
    await changeAfterAttach({ id: `${THEME_ID}-theme` })

    expect(appCss()).toBe(banner(`${THEME_ID}-theme`) + own('.a {}'))
  })

  it.each([
    ['of another app', { 'data-app-styles': 'other|other' }, 'product'],
    ['without any mark', {}, 'product'],
    ['without any mark and an empty product name', {}, ''],
    ['already marked as scoped', { 'data-app-styles': APP_ID, 'data-app-prime-scoped': 'true' }, 'product'],
  ])('given a style %s, when its text changes, then it is not copied', async (_, attributes, productName) => {
    await changeAfterAttach(attributes, productName)

    expect(appCss()).toBe('')
  })

  // Only style elements are theme styles; another element with the attribute comes from foreign code.
  it('given another element with the app attribute, when its text changes, then it is not copied', async () => {
    const element = document.head.appendChild(document.createElement('template'))
    element.dataset.appStyles = APP_ID
    attach()

    element.appendChild(document.createTextNode('.a {}'))
    await flushMutations()

    expect(appCss()).toBe('')
  })
})

describe('attachPrimeReactScoper theme capture', () => {
  afterEach(resetScopers)

  const changeTheme = async (styleId: string, options: Parameters<typeof attach>[0]) => {
    const style = addStyle({ 'data-app-styles': styleId }, '.a {}')
    attach(options)
    style.textContent = '.b {}'
    await flushMutations()
  }

  it('given the theme was captured, when it changes, then the first capture stays', async () => {
    await changeTheme(THEME_ID, { themeStyleId: THEME_ID })

    expect(appCss()).toBe(banner(THEME_ID) + scoped('.a {}'))
  })

  it('given one time theme capture is off, when the theme changes, then the copy follows', async () => {
    await changeTheme(THEME_ID, { themeStyleId: THEME_ID, enableThemeCaptureOnce: false })

    expect(appCss()).toBe(banner(THEME_ID) + scoped('.b {}'))
  })

  it('given a theme style id, when another style changes, then its copy follows', async () => {
    await changeTheme(APP_ID, { themeStyleId: THEME_ID })

    expect(appCss()).toBe(banner(APP_ID) + scoped('.b {}'))
  })
})
