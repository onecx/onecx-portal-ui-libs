import type { StorybookConfig } from '@analogjs/storybook-angular'
import { fileURLToPath } from 'node:url'

const workspaceRoot = fileURLToPath(new URL('../../..', import.meta.url))

const config: StorybookConfig = {
  staticDirs: [{ from: '../assets', to: '/assets' }],
  stories: ['../**/*.@(mdx|stories.@(js|jsx|ts|tsx))'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y', '@storybook/addon-vitest'],
  framework: {
    name: '@analogjs/storybook-angular',
    // Absolute, because `storybook` and the Vitest run start in different directories.
    options: { tsconfig: fileURLToPath(new URL('./tsconfig.json', import.meta.url)) },
  },
  viteFinal: (viteConfig) => ({
    ...viteConfig,
    // Resolves the `@onecx/*` path aliases of tsconfig.base.json.
    resolve: { ...viteConfig.resolve, tsconfigPaths: true },
    // Vite's root is the lib. The sources of the other libs and the node_modules lie in the workspace.
    server: { ...viteConfig.server, fs: { ...viteConfig.server?.fs, allow: [workspaceRoot] } },
    // Some component styles hold `@media (max-width: var(...))`, which browsers ignore and the CSS
    // minifier rejects.
    build: { ...viteConfig.build, cssMinify: false },
  }),
}

export default config
