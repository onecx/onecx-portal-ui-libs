import { ChangeDetectionStrategy, Component, TemplateRef } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { NoopAnimationsModule } from '@angular/platform-browser/animations'
import { provideAppStateServiceMock, provideUserServiceMock } from '@onecx/angular-integration-interface/mocks'
import {
  ensureIntersectionObserverMockExists,
  ensureOriginMockExists,
  provideTranslateTestingService,
} from '@onecx/angular-testing'
import { PrimeTemplate } from '@openng/optimus-ui/api'
import { firstValueFrom } from 'rxjs'
import { AngularAcceleratorModule } from '../../angular-accelerator.module'
import { AngularAcceleratorOptimusModule } from '../../angular-accelerator-optimus.module'
import { ColumnType } from '../../model/column-type.model'
import { DataTableColumn } from '../../model/data-table-column.model'
import { DataListGridComponent } from './data-list-grid.component'

ensureOriginMockExists()
ensureIntersectionObserverMockExists()

const TRANSLATIONS = { en: { OCX_DATA_TABLE: { HEADER: 'Header' } } }

/** The template name the grid projects for each column type. */
export const DEFAULT_NAMES: Record<ColumnType, string> = {
  [ColumnType.STRING]: 'defaultStringListValue',
  [ColumnType.NUMBER]: 'defaultNumberListValue',
  [ColumnType.DATE]: 'defaultDateListValue',
  [ColumnType.RELATIVE_DATE]: 'defaultRelativeDateListValue',
  [ColumnType.TRANSLATION_KEY]: 'defaultTranslationKeyListValue',
}

/** The projected template name the host supplies for each column type. */
export const CONTENT_NAMES: Record<ColumnType, string> = {
  [ColumnType.STRING]: 'stringListValue',
  [ColumnType.NUMBER]: 'numberListValue',
  [ColumnType.DATE]: 'dateListValue',
  [ColumnType.RELATIVE_DATE]: 'relativeDateListValue',
  [ColumnType.TRANSLATION_KEY]: 'translationKeyListValue',
}

@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ocx-data-list-grid
    name="tpl-host"
    [data]="rows"
    [columns]="columns"
    [parentTemplates]="parents"
    [stringListValueTemplate]="stringOverride"
    [numberListValueTemplate]="numberOverride"
    [dateListValueTemplate]="dateOverride"
    [relativeDateListValueTemplate]="relativeDateOverride"
    [translationKeyListValueTemplate]="translationKeyOverride"
  >
    @if (projectColumnTemplates) {
      <ng-template pTemplate="numberListValue" let-rowObject="rowObject" let-column="column">
        number list value
      </ng-template>
      <ng-template pTemplate="dateListValue" let-rowObject="rowObject" let-column="column">
        date list value
      </ng-template>
      <ng-template pTemplate="amountIdListValue" let-rowObject="rowObject" let-column="column">
        amount list value
      </ng-template>
    }
  </ocx-data-list-grid>`,
})
class GridHostComponent {
  rows: Record<string, unknown>[] = [{ amount: 1, birthDate: '2020-01-02', text: 'a' }]
  columns: DataTableColumn[] = []
  parents: PrimeTemplate[] = []
  projectColumnTemplates = true
  stringOverride: TemplateRef<any> | undefined = undefined
  numberOverride: TemplateRef<any> | undefined = undefined
  dateOverride: TemplateRef<any> | undefined = undefined
  relativeDateOverride: TemplateRef<any> | undefined = undefined
  translationKeyOverride: TemplateRef<any> | undefined = undefined
}

export interface HostOverrides {
  parents?: PrimeTemplate[]
  projectColumnTemplates?: boolean
  string?: TemplateRef<any>
  number?: TemplateRef<any>
  date?: TemplateRef<any>
  relativeDate?: TemplateRef<any>
  translationKey?: TemplateRef<any>
}

const OVERRIDE_KEYS: Record<ColumnType, keyof HostOverrides> = {
  [ColumnType.STRING]: 'string',
  [ColumnType.NUMBER]: 'number',
  [ColumnType.DATE]: 'date',
  [ColumnType.RELATIVE_DATE]: 'relativeDate',
  [ColumnType.TRANSLATION_KEY]: 'translationKey',
}

/** Host overrides that supply the given template as the input override of one column type. */
export function overrideFor(columnType: ColumnType, template: TemplateRef<any>): HostOverrides {
  return { [OVERRIDE_KEYS[columnType]]: template }
}

export async function createFixture(overrides: HostOverrides = {}) {
  await TestBed.configureTestingModule({
    declarations: [GridHostComponent, DataListGridComponent],
    imports: [AngularAcceleratorOptimusModule, AngularAcceleratorModule, NoopAnimationsModule],
    providers: [provideTranslateTestingService(TRANSLATIONS), provideUserServiceMock(), provideAppStateServiceMock()],
  }).compileComponents()

  const fixture: ComponentFixture<GridHostComponent> = TestBed.createComponent(GridHostComponent)
  fixture.componentInstance.parents = overrides.parents ?? []
  fixture.componentInstance.projectColumnTemplates = overrides.projectColumnTemplates ?? true
  fixture.componentInstance.stringOverride = overrides.string
  fixture.componentInstance.numberOverride = overrides.number
  fixture.componentInstance.dateOverride = overrides.date
  fixture.componentInstance.relativeDateOverride = overrides.relativeDate
  fixture.componentInstance.translationKeyOverride = overrides.translationKey
  fixture.detectChanges()
  return fixture
}

export function gridOf(fixture: ComponentFixture<GridHostComponent>): DataListGridComponent {
  return fixture.debugElement.children[0].componentInstance as DataListGridComponent
}

export function marker(tag: string): TemplateRef<any> {
  return { templateTag: tag } as unknown as TemplateRef<any>
}

export function named(name: string, template: TemplateRef<any>): PrimeTemplate {
  const primeTemplate = new PrimeTemplate(template)
  primeTemplate.name = name
  return primeTemplate
}

/**
 * The grid resolves its column templates from an effect reacting to the column list,
 * so change detection is run and the fixture awaited instead of waiting for wall-clock time.
 */
export async function setColumns(
  fixture: ComponentFixture<GridHostComponent>,
  columns: DataTableColumn[]
): Promise<void> {
  gridOf(fixture).stateService.columns.set(columns)
  fixture.detectChanges()
  await fixture.whenStable()
}

export function resolve(
  grid: DataListGridComponent,
  columnType: ColumnType,
  id: string
): Promise<TemplateRef<any> | null> {
  const column: DataTableColumn = { id, nameKey: 'OCX_DATA_TABLE.HEADER', columnType }
  return firstValueFrom(grid.getTemplate(column))
}

/**
 * Compares template references by identity. Vitest's own matchers pretty-print a TemplateRef on failure,
 * which can exhaust the worker heap, so the comparison is done here and only a boolean is asserted.
 * An undefined expected value is rejected explicitly so that a missing lookup cannot pass as a match.
 * A null expected value is allowed and means that no template is expected.
 */
export async function expectSameTemplate(
  actual: Promise<TemplateRef<any> | null>,
  expected: TemplateRef<any> | null | undefined
): Promise<void> {
  expect(expected === undefined).toBe(false)
  expect((await actual) === expected).toBe(true)
}
