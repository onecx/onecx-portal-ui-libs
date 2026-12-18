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

class HeaderHost {
  layout: ViewLayout = 'grid'
  clicks = 0
}

@Component({
  standalone: false,
  template: `
    <ocx-interactive-data-view [layout]="layout" [disableFilterView]="false">
      <ng-template #topStart><span data-testid="start">Start</span></ng-template>
      <ng-template #topLeft><button data-testid="left" (click)="clicks = clicks + 1">Left</button></ng-template>
      <ng-template #topCenter><span data-testid="center">Center</span></ng-template>
      <ng-template #topRight><span data-testid="right">Right</span></ng-template>
      <ng-template #topEnd><span data-testid="end">End</span></ng-template>
    </ocx-interactive-data-view>
    <span data-testid="clicks">{{ clicks }}</span>
  `,
})
class ReferenceHost extends HeaderHost {}

@Component({
  standalone: false,
  template: `
    <ocx-interactive-data-view [layout]="layout" [disableFilterView]="false">
      <ng-template pTemplate="topLeft"><span data-testid="left">Left</span></ng-template>
      <ng-template pTemplate="topRight"><span data-testid="right">Right</span></ng-template>
    </ocx-interactive-data-view>
  `,
})
class PrimeHost extends HeaderHost {}

@Component({
  standalone: false,
  template: `
    <ocx-interactive-data-view [layout]="layout">
      <ng-template #topLeft><span data-testid="reference-left">Reference left</span></ng-template>
      <ng-template pTemplate="topLeft"><span data-testid="prime-left">Prime left</span></ng-template>
      <ng-template #topRight><span data-testid="reference-right">Reference right</span></ng-template>
      <ng-template pTemplate="topRight"><span data-testid="prime-right">Prime right</span></ng-template>
    </ocx-interactive-data-view>
  `,
})
class BothFormsHost extends HeaderHost {}

@Component({
  standalone: false,
  template: `
    <ocx-interactive-data-view [layout]="layout">
      <ng-template #topLeft><span data-testid="left">Left</span></ng-template>
    </ocx-interactive-data-view>
  `,
})
class LeftHost extends HeaderHost {}

@Component({
  standalone: false,
  template: `
    <ocx-interactive-data-view [layout]="layout" [disableFilterView]="false">
      <ng-template #topRight><span data-testid="right">Right</span></ng-template>
    </ocx-interactive-data-view>
  `,
})
class RightHost extends HeaderHost {}

@Component({
  standalone: false,
  template: `
    <button type="button" data-testid="toggle" (click)="showReplacements = !showReplacements">Toggle</button>
    <ocx-interactive-data-view [layout]="layout">
      @if (showReplacements) {
        <ng-template #topLeft><span data-testid="left">Left</span></ng-template>
        <ng-template #topRight><span data-testid="right">Right</span></ng-template>
      }
    </ocx-interactive-data-view>
  `,
})
class ConditionalHost extends HeaderHost {
  showReplacements = false
}

async function renderHeader<T extends HeaderHost>(host: Type<T>, layout: ViewLayout) {
  await TestBed.configureTestingModule({
    declarations: [ReferenceHost, PrimeHost, BothFormsHost, LeftHost, RightHost, ConditionalHost],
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
  return fixture
}

describe.each([
  ['template references', ReferenceHost],
  ['pTemplate', PrimeHost],
])('InteractiveDataView replacement slots using %s', (_syntax, host) => {
  it.each(['grid', 'list', 'table'] as const)(
    'given %s layout, when both replacements are provided, then the default controls are replaced',
    async (layout) => {
      const fixture = await renderHeader(host, layout)
      const header: HTMLElement = fixture.nativeElement.querySelector('#interactiveDataViewHeader')

      expect(header.querySelector('[data-testid="left"]')).not.toBeNull()
      expect(header.querySelector('[data-testid="right"]')).not.toBeNull()
      expect(header.querySelector('ocx-data-layout-selection')).toBeNull()
      expect(header.querySelector('ocx-filter-view')).toBeNull()
      expect(header.querySelector('ocx-data-list-grid-sorting')).toBeNull()
      expect(header.querySelector('ocx-column-group-selection')).toBeNull()
      expect(header.querySelector('ocx-custom-group-column-selector')).toBeNull()
      expect(header.querySelector('ocx-slot')).toBeNull()
    }
  )
})

describe('InteractiveDataView replacement slots', () => {
  it.each(['grid', 'list', 'table'] as const)(
    'given %s layout, when replacements are provided, then the additive and center slots remain visible',
    async (layout) => {
      const fixture = await renderHeader(ReferenceHost, layout)
      const header: HTMLElement = fixture.nativeElement.querySelector('#interactiveDataViewHeader')

      expect(header.querySelector('[data-testid="start"]')).not.toBeNull()
      expect(header.querySelector('[data-testid="center"]')).not.toBeNull()
      expect(header.querySelector('[data-testid="end"]')).not.toBeNull()
    }
  )

  it('given a left replacement, when its button is clicked, then the host receives the click', async () => {
    const fixture = await renderHeader(ReferenceHost, 'grid')
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('[data-testid="left"]')

    button.click()
    fixture.detectChanges()

    expect(fixture.nativeElement.querySelector('[data-testid="clicks"]').textContent).toBe('1')
  })

  it('given only a left replacement, when displayed in table layout, then the right controls remain', async () => {
    const fixture = await renderHeader(LeftHost, 'table')
    const header: HTMLElement = fixture.nativeElement.querySelector('#interactiveDataViewHeader')

    expect(header.querySelector('[data-testid="left"]')).not.toBeNull()
    expect(header.querySelector('ocx-data-layout-selection')).toBeNull()
    expect(header.querySelector('ocx-column-group-selection')).not.toBeNull()
    expect(header.querySelector('ocx-custom-group-column-selector')).not.toBeNull()
  })

  it('given only a right replacement, when displayed in grid layout, then the left controls remain', async () => {
    const fixture = await renderHeader(RightHost, 'grid')
    const header: HTMLElement = fixture.nativeElement.querySelector('#interactiveDataViewHeader')

    expect(header.querySelector('[data-testid="right"]')).not.toBeNull()
    expect(header.querySelector('ocx-data-list-grid-sorting')).toBeNull()
    expect(header.querySelector('ocx-data-layout-selection')).not.toBeNull()
    expect(header.querySelector('ocx-filter-view')).not.toBeNull()
  })

  it('given both template forms, when displayed, then local templates take precedence for each side', async () => {
    const fixture = await renderHeader(BothFormsHost, 'grid')
    const header: HTMLElement = fixture.nativeElement.querySelector('#interactiveDataViewHeader')

    expect(header.querySelector('[data-testid="reference-left"]')).not.toBeNull()
    expect(header.querySelector('[data-testid="reference-right"]')).not.toBeNull()
    expect(header.querySelector('[data-testid="prime-left"]')).toBeNull()
    expect(header.querySelector('[data-testid="prime-right"]')).toBeNull()
  })

  it('given conditional replacements, when they are removed, then the default controls return', async () => {
    const fixture = await renderHeader(ConditionalHost, 'table')
    const header: HTMLElement = fixture.nativeElement.querySelector('#interactiveDataViewHeader')
    const toggle: HTMLButtonElement = fixture.nativeElement.querySelector('[data-testid="toggle"]')
    toggle.click()
    fixture.detectChanges()
    await fixture.whenStable()
    fixture.detectChanges()
    expect(header.querySelector('[data-testid="left"]')).not.toBeNull()
    expect(header.querySelector('[data-testid="right"]')).not.toBeNull()

    toggle.click()
    fixture.detectChanges()
    await fixture.whenStable()
    fixture.detectChanges()

    expect(header.querySelector('[data-testid="left"]')).toBeNull()
    expect(header.querySelector('[data-testid="right"]')).toBeNull()
    expect(header.querySelector('ocx-data-layout-selection')).not.toBeNull()
    expect(header.querySelector('ocx-custom-group-column-selector')).not.toBeNull()
  })
})
