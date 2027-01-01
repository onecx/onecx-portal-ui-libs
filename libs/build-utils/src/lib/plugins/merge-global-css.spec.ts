import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import webpack, { Compiler, WebpackPluginInstance } from 'webpack'
// Loaded through Vitest (not `require`), so that the mutation check relates this spec to the plugin.
import './merge-global-css.cjs'

type MergePlugin = new (options?: { bundles?: string[] }) => WebpackPluginInstance

let MergeGlobalCssPlugin: MergePlugin
let DefaultExport: MergePlugin

beforeAll(async () => {
  const module = await vi.importActual<{ default: MergePlugin; MergeGlobalCssPlugin: MergePlugin }>(
    './merge-global-css.cjs'
  )
  DefaultExport = module.default
  MergeGlobalCssPlugin = module.MergeGlobalCssPlugin
})

/** Emits the assets before the report stage, as the style loaders of an app do. */
function emitAssets(assets: Record<string, string | Buffer>): WebpackPluginInstance {
  return {
    apply(compiler: Compiler) {
      compiler.hooks.thisCompilation.tap('EmitAssets', (compilation) => {
        const stage = webpack.Compilation.PROCESS_ASSETS_STAGE_ANALYSE
        compilation.hooks.processAssets.tap({ name: 'EmitAssets', stage }, () => {
          Object.entries(assets).forEach(([name, content]) =>
            compilation.emitAsset(name, new webpack.sources.RawSource(content))
          )
        })
      })
    },
  }
}

// Each test runs a real webpack build, which can take longer than the default timeout on a loaded machine.
describe('MergeGlobalCssPlugin', { timeout: 30000 }, () => {
  let directory: string

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'merge-css-'))
    writeFileSync(join(directory, 'entry.js'), '')
    vi.spyOn(console, 'log').mockImplementation(() => undefined)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
    if (directory) rmSync(directory, { recursive: true, force: true })
  })

  function build(assets: Record<string, string | Buffer>, ...plugins: WebpackPluginInstance[]) {
    const compiler = webpack({
      context: directory,
      entry: './entry.js',
      mode: 'development',
      devtool: false,
      output: { path: join(directory, 'dist') },
      plugins: [emitAssets(assets), ...plugins],
    })
    return new Promise<webpack.Compilation>((resolve, reject) => {
      compiler.run((error, stats) => (stats ? resolve(stats.compilation) : reject(error)))
    })
  }

  /** The content of a written output file, or undefined if the build did not emit it. */
  function written(name: string): string | undefined {
    const file = join(directory, 'dist', name)
    return existsSync(file) ? readFileSync(file, 'utf8') : undefined
  }

  async function mergedCss(assets: Record<string, string | Buffer>, plugin = new MergeGlobalCssPlugin()) {
    await build(assets, plugin)
    return written('styles.css')
  }

  it('given hashed global and tailwind bundles, when the app is built, then styles.css holds both with tailwind last', async () => {
    await expect(mergedCss({ 'tailwind.def.css': '.tw {}', 'styles.abc.css': 'body {}' })).resolves.toBe(
      'body {}\n.tw {}'
    )
  })

  it('given the default export, when the app is built, then the bundles are merged', async () => {
    const assets = { 'styles.abc.css': 'a {}', 'tailwind.def.css': 'b {}' }

    await expect(mergedCss(assets, new DefaultExport())).resolves.toBe('a {}\nb {}')
  })

  it('given a custom bundle order, when the app is built, then styles.css follows that order', async () => {
    const assets = { 'styles.abc.css': 'a {}', 'tailwind.def.css': 'b {}' }
    const plugin = new MergeGlobalCssPlugin({ bundles: ['tailwind', 'styles'] })

    await expect(mergedCss(assets, plugin)).resolves.toBe('b {}\na {}')
  })

  it('given an unhashed styles.css, when the app is built, then it is replaced by the merged content without errors', async () => {
    const compilation = await build({ 'styles.css': 'a {}', 'tailwind.css': 'b {}' }, new MergeGlobalCssPlugin())

    expect([compilation.errors, written('styles.css')]).toEqual([[], 'a {}\nb {}'])
  })

  it('given a merged tailwind bundle, when the app is built, then the bundle itself is left as it was', async () => {
    await build({ 'styles.css': 'a {}', 'tailwind.css': 'b {}' }, new MergeGlobalCssPlugin())

    expect(written('tailwind.css')).toBe('b {}')
  })

  it.each([
    ['no css bundle of the list', { 'theme.abc.css': 'a {}' }],
    ['a name that only starts like a bundle', { 'stylesheets.abc.css': 'a {}' }],
    ['a name that only ends like a bundle', { 'mystyles.abc.css': 'a {}' }],
    ['only a script named like a bundle', { 'styles.abc.js': '' }],
  ])('given %s, when the app is built, then no styles.css is emitted', async (_case, assets) => {
    await expect(mergedCss(assets)).resolves.toBeUndefined()
  })

  it('given a bundle held as a buffer, when the app is built, then its text is merged', async () => {
    const assets = { 'styles.abc.css': Buffer.from('a {}'), 'tailwind.def.css': 'b {}' }

    await expect(mergedCss(assets)).resolves.toBe('a {}\nb {}')
  })

  it('given the debug variable is set, when the app is built, then the bundles are still merged', async () => {
    vi.stubEnv('MERGE_CSS_DEBUG', 'true')

    await expect(mergedCss({ 'styles.abc.css': 'a {}' })).resolves.toBe('a {}')
  })

  it('given a compiler logger that throws, when the app is built, then the build still merges the bundles', async () => {
    // Another tool of the consuming app can put its own logger on the compiler.
    const brokenLogger: WebpackPluginInstance = {
      apply(compiler: Compiler) {
        const info = () => {
          throw new Error('logger is broken')
        }
        Object.assign(compiler, { logger: { info } })
      },
    }

    const compilation = await build({ 'styles.abc.css': 'a {}' }, brokenLogger, new MergeGlobalCssPlugin())

    expect([compilation.errors, written('styles.css')]).toEqual([[], 'a {}'])
  })
})
