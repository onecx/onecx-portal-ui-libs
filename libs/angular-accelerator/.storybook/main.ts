import type { StorybookConfig } from '@storybook/angular'
import webpack from 'webpack'

const config: StorybookConfig = {
  staticDirs: [{ from: '../assets', to: '/assets' }],
  stories: ['../**/*.@(mdx|stories.@(js|jsx|ts|tsx))'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  framework: {
    name: '@storybook/angular',
    options: {},
  },
  // Angular 22's fesm bundles reference bare compiler globals (e.g. `ngDevMode || ngServerMode`
  // inside bootstrapApplication). The Angular CLI normally injects these via the esbuild/bazel
  // builders or the terser minifier, but Storybook's webpack builder disables the minifier and
  // never defines them, so the preview crashes with "ngServerMode is not defined" at runtime.
  // Define them here, mirroring Angular's own builder defaults (JIT build, not server-side).
  webpackFinal: (config) => {
    config.plugins = config.plugins ?? []
    config.plugins.push(
      new webpack.DefinePlugin({
        ngDevMode: false,
        ngServerMode: false,
        ngJitMode: true,
        ngHmrMode: false,
      })
    )
    return config
  },
}

export default config

// To customize your webpack configuration you can use the webpackFinal field.
// Check https://storybook.js.org/docs/react/builders/webpack#extending-storybooks-webpack-config
// and https://nx.dev/recipes/storybook/custom-builder-configs
