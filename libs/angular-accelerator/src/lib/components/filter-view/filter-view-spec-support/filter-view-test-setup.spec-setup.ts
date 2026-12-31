import type { ComponentFixture } from '@angular/core/testing'
import { TestBed } from '@angular/core/testing'
import { TranslateService, TranslationObject } from '@ngx-translate/core'
import { firstValueFrom } from 'rxjs'
import { FilterViewComponent } from '../filter-view.component'
import { ColumnType } from '../../../model/column-type.model'
import { configureFilterViewTestModule } from './filter-view-test-module.spec-setup'
import type { DataTableColumn } from '../../../model/data-table-column.model'
import type { Filter } from '../../../model/filter.model'

/** A column that can be filtered, named by its key like every column of the library is. */
export function filterColumn(id: string): DataTableColumn {
  return { id, nameKey: id.toUpperCase(), columnType: ColumnType.STRING, filterable: true } as DataTableColumn
}

/** What a spec gets out of the shared set-up: the component under test and its host element. */
export interface FilterViewUnderTest {
  fixture: ComponentFixture<FilterViewComponent>
  host: HTMLElement
}

/** The inputs a spec sets before it starts checking; every one of them has a default. */
export interface FilterViewSetup {
  displayMode?: 'chips' | 'button'
  columns?: DataTableColumn[]
  filters?: Filter[]
}

/**
 * Configures the TestBed the filter view specs need and creates one configured component.
 *
 * The filter view is not standalone and reaches into a popover, a chip and a tooltip module, so
 * every spec that renders it repeats this whole set-up; one shared builder keeps those specs about
 * the behaviour they check instead.
 */
export async function createFilterView(setup: FilterViewSetup = {}): Promise<FilterViewUnderTest> {
  await configureFilterViewTestBed()
  return configureFilterView(setup)
}

/**
 * Configures the test module without creating a component, so a spec can create as many instances
 * of it as it compares. `TestBed.resetTestingModule` keeps every spec independent.
 *
 * Pass `translate` to render with real translations: a spec that checks a name built from several
 * message keys has to see the translated text, not the keys the fake loader answers with. The
 * language is switched and awaited, because `TranslateService.use` only makes the translations
 * available once its observable completes; reading a key before that answers with the key itself.
 *
 * The map is keyed by language and exactly one language is activated: the first key, since a fake
 * loader can only serve the one it is asked for. Pass a single language to stay unambiguous.
 */
export async function configureFilterViewTestBed(translate?: Record<string, TranslationObject>): Promise<void> {
  TestBed.resetTestingModule()
  await TestBed.configureTestingModule(configureFilterViewTestModule(translate)).compileComponents()
  const language = translate && Object.keys(translate)[0]
  if (language) {
    await firstValueFrom(TestBed.inject(TranslateService).use(language))
  }
}

/** Creates one component in the already configured test module and lets its inputs render. */
export async function configureFilterView(setup: FilterViewSetup = {}): Promise<FilterViewUnderTest> {
  const fixture = TestBed.createComponent(FilterViewComponent)
  fixture.componentRef.setInput('displayMode', setup.displayMode ?? 'button')
  fixture.componentRef.setInput('columns', setup.columns ?? [])
  fixture.componentRef.setInput('filters', setup.filters ?? [])
  fixture.componentRef.setInput('templates', undefined)
  await render(fixture)
  return { fixture, host: fixture.nativeElement as HTMLElement }
}

/**
 * Runs the render hooks a change schedules, like consecutive browser frames would.
 *
 * One pass runs the change detection the fixture has pending and then waits until the fixture is
 * stable. A chip that was just removed and the focus move that follows it only reach the DOM once
 * those hooks have run, so the passes repeat until nothing is scheduled anymore; the pass that
 * finds the fixture stable leaves the last change written and returns.
 */
export function render(fixture: ComponentFixture<FilterViewComponent>): Promise<void> {
  return renderPass(fixture)
    .then(() => renderPass(fixture))
    .then(() => renderPass(fixture))
}

function renderPass(fixture: ComponentFixture<FilterViewComponent>): Promise<void> {
  fixture.detectChanges()
  return fixture.whenStable()
}

/** Sets the inputs that decide which chips and rows are shown and lets them render. */
export async function show(
  fixture: ComponentFixture<FilterViewComponent>,
  columns: DataTableColumn[],
  filters: Filter[]
): Promise<void> {
  fixture.componentRef.setInput('columns', columns)
  fixture.componentRef.setInput('filters', filters)
  await render(fixture)
}
