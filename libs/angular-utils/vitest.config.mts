import type { Plugin } from 'vite'
import { defineConfig, mergeConfig } from 'vitest/config'
import { createVitestConfig } from '../../vitest-config-factory'

// ThemeConfigService awaits `import()`. Jest compiled it to a resolved promise, which `tick()` flushes inside
// `fakeAsync`. Vite loads the module on the real event loop, which `tick()` cannot flush: import it statically.
function importEagerly(file: string): Plugin {
  return {
    name: 'onecx-eager-dynamic-imports',
    enforce: 'post',
    transform(code, id) {
      if (!id.endsWith(file)) return
      const imports: string[] = []
      const rewritten = code.replaceAll(/\bimport\((['"])(\.[^'"]+)\1\)/g, (_match, _quote, path: string) => {
        const name = `__onecxEager${imports.length}`
        imports.push(`import * as ${name} from '${path}'`)
        return `Promise.resolve(${name})`
      })
      return { code: [rewritten, ...imports].join('\n'), map: null }
    },
  }
}

export default defineConfig(
  mergeConfig(
    createVitestConfig({
      projectName: 'angular-utils',
      projectRoot: import.meta.dirname,
      environment: 'jsdom',
      angular: true,
      strictTemplates: true,
      setupFiles: [`${import.meta.dirname}/src/vitest.setup.ts`],
      include: [
        'src/lib/**/*.spec.ts',
        'guards/**/*.spec.ts',
        'cdk/**/*.spec.ts',
        'style/**/*.spec.ts',
        'theme/**/*.spec.ts',
      ],
    }),
    { plugins: [importEagerly('/theme/optimus/src/services/theme-config.service.ts')] }
  )
)
