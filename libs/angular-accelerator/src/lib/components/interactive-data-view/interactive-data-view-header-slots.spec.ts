import { NgTemplateOutlet } from '@angular/common'
import { Component, Type } from '@angular/core'
import { provideHttpClient } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { provideRouter } from '@angular/router'
import { provideAppStateServiceMock, provideUserServiceMock } from '@onecx/angular-integration-interface/mocks'
import { SlotService } from '@onecx/angular-remote-components'
import { provideTranslateTestingService } from '@onecx/angular-testing'
import { PrimeTemplate } from '@openng/optimus-ui/api'
import { of } from 'rxjs'
import { AngularAcceleratorModule } from '../../angular-accelerator.module'
import { ViewLayout } from '../../model/view-layout.model'

class HeaderSlotHost {
  layout: ViewLayout = 'grid'
}

@Component({
  standalone: false,
  template: `
    <ocx-interactive-data-view [layout]="layout">
      <ng-template #topStart><span data-testid="start">Start</span></ng-template>
      <ng-template #topEnd><span data-testid="end">End</span></ng-template>
    </ocx-interactive-data-view>
  `,
})
class ReferenceHost extends HeaderSlotHost {}

@Component({
  standalone: false,
  template: `
    <ocx-interactive-data-view [layout]="layout">
      <ng-template pTemplate="topStart"><span data-testid="start">Start</span></ng-template>
      <ng-template pTemplate="topEnd"><span data-testid="end">End</span></ng-template>
    </ocx-interactive-data-view>
  `,
})
class PrimeTemplateHost extends HeaderSlotHost {}

@Component({
  standalone: false,
  template: `
    <ocx-interactive-data-view [layout]="layout">
      <ng-template #topStart><span data-testid="reference-start">Reference start</span></ng-template>
      <ng-template pTemplate="topStart"><span data-testid="prime-start">Prime start</span></ng-template>
      <ng-template #topEnd><span data-testid="reference-end">Reference end</span></ng-template>
      <ng-template pTemplate="topEnd"><span data-testid="prime-end">Prime end</span></ng-template>
    </ocx-interactive-data-view>
  `,
})
class BothTemplatesHost extends HeaderSlotHost {}

@Component({
  standalone: false,
  template: `
    <ocx-interactive-data-view [layout]="layout">
      <ng-template #topStart let-layoutSelection="dataLayoutSelectionTemplate">
        <div data-testid="start">
          <ng-container [ngTemplateOutlet]="layoutSelection"></ng-container>
        </div>
      </ng-template>
      <ng-template #topEnd let-sorting="listGridSortingTemplate" let-selector="customGroupColumnSelectorTemplate">
        <div data-testid="end">
          <ng-container [ngTemplateOutlet]="sorting"></ng-container>
          <ng-container [ngTemplateOutlet]="selector"></ng-container>
        </div>
      </ng-template>
    </ocx-interactive-data-view>
  `,
})
class ContextHost extends HeaderSlotHost {}

async function renderHeader(host: Type<HeaderSlotHost>, layout: ViewLayout): Promise<HTMLElement> {
  await TestBed.configureTestingModule({
    declarations: [ReferenceHost, PrimeTemplateHost, BothTemplatesHost, ContextHost],
    imports: [AngularAcceleratorModule, PrimeTemplate, NgTemplateOutlet],
    providers: [
      provideTranslateTestingService({ en: {} }),
      provideUserServiceMock(),
      provideAppStateServiceMock(),
      provideHttpClient(),
      provideHttpClientTesting(),
      provideRouter([]),
      { provide: SlotService, useValue: { isSomeComponentDefinedForSlot: () => of(false) } },
    ],
  }).compileComponents()

  const fixture = TestBed.createComponent(host)
  fixture.componentInstance.layout = layout
  fixture.detectChanges()
  await fixture.whenStable()
  fixture.detectChanges()
  return fixture.nativeElement
}

describe.each([
  ['template references', ReferenceHost],
  ['PrimeTemplate', PrimeTemplateHost],
])('InteractiveDataView header slots using %s', (_syntax, host) => {
  it.each(['grid', 'list', 'table'] as const)(
    'given %s layout, when topStart is provided, then it replaces the default layout selection',
    async (layout) => {
      const root = await renderHeader(host, layout)

      expect(root.querySelector('[data-testid="start"]')).not.toBeNull()
      expect(root.querySelector('#interactiveDataViewHeader ocx-data-layout-selection')).toBeNull()
    }
  )

  it.each(['grid', 'list'] as const)(
    'given %s layout, when topEnd is provided, then it replaces the default sorting',
    async (layout) => {
      const root = await renderHeader(host, layout)

      expect(root.querySelector('[data-testid="end"]')).not.toBeNull()
      expect(root.querySelector('#interactiveDataViewHeader ocx-data-list-grid-sorting')).toBeNull()
    }
  )

  it.each(['grid', 'list', 'table'] as const)(
    'given %s layout, when header templates are provided, then their content is laid out like the default controls',
    async (layout) => {
      const root = await renderHeader(host, layout)
      const startContainer = root.querySelector('[data-testid="start"]')?.parentElement
      const endContainer = root.querySelector('[data-testid="end"]')?.parentElement

      expect(startContainer?.className).toBe('flex flex-wrap justify-start items-center gap-2')
      expect(endContainer?.className).toBe('flex flex-wrap items-center gap-2')
    }
  )

  it('given table layout, when topEnd is provided, then it replaces the default column selector', async () => {
    const root = await renderHeader(host, 'table')

    expect(root.querySelector('[data-testid="end"]')).not.toBeNull()
    expect(root.querySelector('#interactiveDataViewHeader ocx-custom-group-column-selector')).toBeNull()
  })
})

describe('InteractiveDataView header template context', () => {
  it('given topStart renders the layout selection reference, when the header renders, then the layout selection is inside topStart', async () => {
    const root = await renderHeader(ContextHost, 'grid')

    expect(root.querySelector('[data-testid="start"] ocx-data-layout-selection')).not.toBeNull()
  })

  it.each(['grid', 'list'] as const)(
    'given topEnd renders the sorting reference in %s layout, when the header renders, then the sorting is inside topEnd',
    async (layout) => {
      const root = await renderHeader(ContextHost, layout)

      expect(root.querySelector('[data-testid="end"] ocx-data-list-grid-sorting')).not.toBeNull()
    }
  )

  it('given topEnd renders the column selector reference in table layout, when the header renders, then the column selector is inside topEnd', async () => {
    const root = await renderHeader(ContextHost, 'table')

    expect(root.querySelector('[data-testid="end"] ocx-custom-group-column-selector')).not.toBeNull()
  })
})

describe('InteractiveDataView header template precedence', () => {
  it('given both topStart forms, when the header renders, then the pTemplate content is shown', async () => {
    const root = await renderHeader(BothTemplatesHost, 'grid')

    expect(root.querySelector('[data-testid="prime-start"]')).not.toBeNull()
    expect(root.querySelector('[data-testid="reference-start"]')).toBeNull()
  })

  it.each(['grid', 'table'] as const)(
    'given both topEnd forms in %s layout, when the header renders, then the pTemplate content is shown',
    async (layout) => {
      const root = await renderHeader(BothTemplatesHost, layout)

      expect(root.querySelector('[data-testid="prime-end"]')).not.toBeNull()
      expect(root.querySelector('[data-testid="reference-end"]')).toBeNull()
    }
  )
})
