import { defineConfig } from 'vitest/config'
import { createVitestConfig } from '../../vitest-config-factory'

export default defineConfig(
  createVitestConfig({
    projectName: 'angular-accelerator',
    projectRoot: import.meta.dirname,
    environment: 'happy-dom',
    angular: true,
    setupFiles: [`${import.meta.dirname}/src/vitest.setup.ts`],
    include: [
      'src/lib/components/column-group-selection/column-group-selection.component.spec.ts',
      'src/lib/components/consent/consent.component.spec.ts',
      'src/lib/components/content-container/content-container.component.spec.ts',
      'src/lib/components/content/content.component.spec.ts',
      'src/lib/components/custom-group-column-selector/custom-group-column-selector.component.spec.ts',
      'src/lib/components/data-layout-selection/data-layout-selection.component.spec.ts',
      'src/lib/components/data-list-grid-sorting/data-list-grid-sorting.component.spec.ts',
      'src/lib/components/data-list-grid/data-list-grid.component.spec.ts',
      'src/lib/components/data-sort-base/data-sort-base.spec.ts',
      'src/lib/components/data-table/data-table.component.spec.ts',
      'src/lib/components/data-view/data-view.component.spec.ts',
      'src/lib/components/diagram/diagram.component.spec.ts',
      'src/lib/components/dialog/dialog-content/dialog-content.component.spec.ts',
      'src/lib/components/dialog/dialog-footer/dialog-footer.component.spec.ts',
      'src/lib/components/dialog/dialog-inline/dialog-inline.component.spec.ts',
      'src/lib/components/dialog/dialog-message-content/dialog-message-content.component.spec.ts',
      'src/lib/components/filter-view/add-filter-dialog/add-filter-dialog.component.integration.spec.ts',
      'src/lib/components/filter-view/add-filter-dialog/add-filter-dialog.component.spec.ts',
      'src/lib/components/filter-view/filter-view.component.spec.ts',
      'src/lib/components/group-by-count-diagram/group-by-count-diagram.component.spec.ts',
      'src/lib/components/interactive-data-view/interactive-data-view.component.spec.ts',
      'src/lib/components/lifecycle/lifecycle.component.spec.ts',
    ],
  })
)
