import postcss, { AcceptedPlugin, Plugin, PluginCreator } from 'postcss'
// Loaded through Vitest (not `require`), so that the mutation check relates this spec to the plugin.
import './tailwind-postcss.cjs'

// `@tailwindcss/postcss` is a peer of the consuming app and not installed here. The plugin loads it with
// `require`, which `vi.mock` cannot intercept, so Node's module loader answers for this one id.
const { originalLoad, NodeModule, tailwind } = vi.hoisted(() => {
  const NodeModule = require('node:module')
  const originalLoad = NodeModule._load
  const tailwind: { plugin?: () => unknown } = {}
  NodeModule._load = function (request: string, ...rest: unknown[]) {
    return request === '@tailwindcss/postcss' ? tailwind.plugin : originalLoad.call(this, request, ...rest)
  }
  return { originalLoad, NodeModule, tailwind }
})

// The stand-in for Tailwind marks the root it compiled with the `from` path it was given.
tailwind.plugin = (): Plugin => ({
  postcssPlugin: 'fake-tailwind',
  Once(root, { result }) {
    root.append({ text: `compiled from ${result.opts.from}` })
  },
})

let createPlugin: PluginCreator<{ entry?: string }>

beforeAll(async () => {
  const module = await vi.importActual<{ default: PluginCreator<{ entry?: string }> }>('./tailwind-postcss.cjs')
  createPlugin = module.default
})

const CSS = 'a {}'
const compiledFrom = (from: string) => `a {}\n/* compiled from ${from} */`

async function run(from: string | undefined, plugin: AcceptedPlugin = createPlugin()) {
  const result = await postcss([plugin]).process(CSS, { from, map: false })
  return result.css
}

describe('createAppTailwindPostCssPlugin', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  afterAll(() => {
    NodeModule._load = originalLoad
  })

  it('given a postcss config, when the plugin is loaded, then postcss recognizes it as a plugin factory', () => {
    expect(createPlugin.postcss).toBe(true)
  })

  it('given the factory, when a plugin is created, then it carries its postcss name', () => {
    expect(createPlugin()).toMatchObject({ postcssPlugin: 'onecx-app-tailwind' })
  })

  it('given the tailwind entry, when it is processed, then Tailwind compiles it from that file', async () => {
    await expect(run('/x/tailwind.css')).resolves.toBe(compiledFrom('/x/tailwind.css'))
  })

  it('given another stylesheet, when it is processed, then it is left unchanged', async () => {
    await expect(run('/x/styles.css')).resolves.toBe(CSS)
  })

  it('given the entry with a webpack query, when it is processed, then Tailwind compiles it', async () => {
    await expect(run('/x/tailwind.css?v=1')).resolves.toBe(compiledFrom('/x/tailwind.css?v=1'))
  })

  it('given a custom entry, when that file is processed, then Tailwind compiles it', async () => {
    await expect(run('/x/app.css', createPlugin({ entry: 'app.css' }))).resolves.toBe(compiledFrom('/x/app.css'))
  })

  it('given a custom entry, when tailwind.css is processed, then it is left unchanged', async () => {
    await expect(run('/x/tailwind.css', createPlugin({ entry: 'app.css' }))).resolves.toBe(CSS)
  })

  it('given a root without its own source, when processed from the entry, then Tailwind compiles it', async () => {
    const root = postcss.root().append(postcss.rule({ selector: 'a' }))

    const result = await postcss([createPlugin()]).process(root, { from: '/x/tailwind.css', map: false })

    expect(result.css).toContain('compiled from /x/tailwind.css')
  })

  it('given a root parsed from another file, when processed as the entry, then its own file decides', async () => {
    const root = postcss.parse(CSS, { from: '/x/styles.css' })

    const result = await postcss([createPlugin()]).process(root, { from: '/x/tailwind.css', map: false })

    expect(result.css).toBe(CSS)
  })

  it('given no file information at all, when the css is processed, then it is left unchanged', async () => {
    await expect(run(undefined)).resolves.toBe(CSS)
  })

  it('given a second plugin instance, when the entry is processed, then it is compiled too', async () => {
    await run('/x/tailwind.css', createPlugin())

    await expect(run('/y/tailwind.css', createPlugin())).resolves.toBe(compiledFrom('/y/tailwind.css'))
  })

  it('given one plugin instance, when the entry is processed a second time, then it is compiled again', async () => {
    const plugin = createPlugin()
    await run('/x/tailwind.css', plugin)

    await expect(run('/y/tailwind.css', plugin)).resolves.toBe(compiledFrom('/y/tailwind.css'))
  })
})
