import { a11yGate, forgetOpenRequests } from '../../.storybook/a11y-browser-gate'
import type { A11yGateParameters } from '../../.storybook/a11y-gate'

// The gate wraps `fetch` when it is loaded, so the stub has to be in place before the import.
const answers = vi.hoisted(() => {
  const pending: (() => void)[] = []
  globalThis.fetch = () => new Promise<Response>((resolve) => pending.push(() => resolve(new Response())))
  return pending
})

// happy-dom has no FontFaceSet; the gate runs in Chromium.
Object.defineProperty(document, 'fonts', { value: { ready: Promise.resolve() } })

const VIOLATION = '<button></button>'

function run(html: string, a11y?: A11yGateParameters): Promise<void> {
  const canvasElement = document.createElement('div')
  canvasElement.innerHTML = html
  document.body.replaceChildren(canvasElement)
  return a11yGate({ canvasElement, parameters: { a11y }, title: 'Components/Demo', name: 'Story' })
}

function button(): HTMLButtonElement {
  return document.querySelector('button') as HTMLButtonElement
}

describe('Storybook a11y gate of the Vitest run', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    forgetOpenRequests()
  })

  it('passes a story without violations', async () => {
    await expect(run('<button>Save</button>')).resolves.toBeUndefined()
  })

  it('fails a story with a violation and names the rule', async () => {
    await expect(run(VIOLATION)).rejects.toThrow(/in gated story "Components\/Demo > Story"[\s\S]*button-name/)
  })

  it('runs the best-practice rules that carry no WCAG tag', async () => {
    await expect(run('<div tabindex="5">Save</div>')).rejects.toThrow(/tabindex/)
  })

  it('only warns about a violation in todo mode', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    await expect(run(VIOLATION, { test: 'todo' })).resolves.toBeUndefined()

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('button-name'))
  })

  it.each([{ test: 'off' as const }, { disable: true }])('skips a story with %o', async (a11y) => {
    await expect(run(VIOLATION, a11y)).resolves.toBeUndefined()
  })

  it('fails a violation in a story with a misspelled mode', async () => {
    await expect(run(VIOLATION, { test: 'warn' } as unknown as A11yGateParameters)).rejects.toThrow(
      'Unknown a11y gate mode "warn"'
    )
  })

  it('fails a story that renders nothing', async () => {
    await expect(run('')).rejects.toThrow('is still empty')
  })

  it('scans a story only once it stops changing', async () => {
    const result = run(VIOLATION)
    setTimeout(() => (button().textContent = 'Save'), 100)

    await expect(result).resolves.toBeUndefined()
  })

  it('scans a story only once its requests are answered', async () => {
    void fetch('/assets/i18n/en.json')
    const result = run(VIOLATION)
    setTimeout(() => {
      answers.pop()?.()
      button().textContent = 'Save'
    }, 1_000)

    await expect(result).resolves.toBeUndefined()
  })

  it('fails a story whose requests stay unanswered, instead of scanning it', async () => {
    void fetch('/assets/i18n/en.json')

    await expect(run(VIOLATION)).rejects.toThrow('did not settle, 1 requests open')
  })

  it('does not count a request an earlier story left open', async () => {
    void fetch('/assets/i18n/en.json')
    forgetOpenRequests()

    await expect(run('<button>Save</button>')).resolves.toBeUndefined()
  })
})
