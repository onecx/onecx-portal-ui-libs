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

async function renderHeader(host: Type<HeaderSlotHost>, layout: ViewLayout): Promise<HTMLElement> {
  await TestBed.configureTestingModule({
    declarations: [ReferenceHost, PrimeTemplateHost, BothTemplatesHost],
    imports: [AngularAcceleratorModule, PrimeTemplate],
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

function findElement(root: HTMLElement, selector: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(selector)
  if (!element) throw new Error(`Expected element not found: ${selector}`)
  return element
}

describe.each([
  ['template references', ReferenceHost],
  ['PrimeTemplate', PrimeTemplateHost],
])('InteractiveDataView header slots using %s', (_syntax, host) => {
  it.each(['grid', 'list', 'table'] as const)(
    'given %s layout, when header templates are provided, then topStart precedes the layout controls',
    async (layout) => {
      const root = await renderHeader(host, layout)
      const start = findElement(root, '[data-testid="start"]')
      const control = findElement(root, '#interactiveDataViewHeader ocx-data-layout-selection')

      expect(start.parentElement?.parentElement).toBe(control.parentElement)
      expect(start.compareDocumentPosition(control) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    }
  )

  it.each(['grid', 'list'] as const)(
    'given %s layout, when topEnd is provided, then it follows sorting in the same control group',
    async (layout) => {
      const root = await renderHeader(host, layout)
      const end = findElement(root, '[data-testid="end"]')
      const sorting = findElement(root, '#interactiveDataViewHeader ocx-data-list-grid-sorting')

      expect(end.parentElement?.parentElement).toBe(sorting.parentElement)
      expect(sorting.compareDocumentPosition(end) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    }
  )

  it('given table layout, when topEnd is provided, then it follows the column selector in the same control group', async () => {
    const root = await renderHeader(host, 'table')
    const end = findElement(root, '[data-testid="end"]')
    const selector = findElement(root, '#interactiveDataViewHeader ocx-custom-group-column-selector')

    expect(end.parentElement?.parentElement).toBe(selector.parentElement)
    expect(selector.compareDocumentPosition(end) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(root.querySelector('#interactiveDataViewHeader ocx-data-list-grid-sorting')).toBeNull()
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
