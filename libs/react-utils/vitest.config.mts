import { defineConfig } from 'vitest/config'
import { createVitestConfig } from '../../vitest-config-factory'

export default defineConfig(
  createVitestConfig({
    projectName: 'react-utils',
    projectRoot: import.meta.dirname,
    environment: 'jsdom',
    include: [
      'src/lib/guards/hooks/use-guard-check.test.tsx',
      'src/lib/guards/hooks/use-guard-deactivation.test.tsx',
      'src/lib/guards/hooks/use-guards-gatherer.test.tsx',
      'src/lib/guards/hooks/use-guards.test.tsx',
      'src/lib/guards/hooks/use-wrapped-guards.test.tsx',
      'src/lib/guards/services/guards-gatherer.test.ts',
      'src/lib/guards/services/guards-navigation-controller.test.ts',
      'src/lib/guards/utils/activate-guards-wrapper.utils.test.ts',
      'src/lib/guards/utils/deactivate-guards-wrapper.utils.test.ts',
      'src/lib/guards/utils/guard-handles.utils.test.ts',
      'src/lib/guards/utils/guards-utils.utils.test.ts',
      'src/lib/guards/utils/wrap-guards.utils.test.ts',
      'src/lib/styling/primeReact/contexts/app/index.test.tsx',
      'src/lib/styling/primeReact/contexts/remotes/index.test.tsx',
      'src/lib/styling/primeReact/dynamicScoping/functions/appendIntermediateStyleData.test.ts',
      'src/lib/styling/primeReact/dynamicScoping/functions/findElementWithStyleDataOrIntermediateStyleData.test.ts',
      'src/lib/styling/primeReact/dynamicScoping/functions/getStyleDataOrIntermediateStyleData.test.ts',
      'src/lib/styling/primeReact/dynamicScoping/functions/onecx-trigger-element.test.ts',
      'src/lib/styling/primeReact/scopingFunctionality/index.test.ts',
      'src/lib/styling/primeReact/theme/StyleRegistry.test.tsx',
      'src/lib/styling/primeReact/theme/applyThemeVariables.test.ts',
    ],
    setupFiles: [`${import.meta.dirname}/src/test-setup.ts`],
  })
)
