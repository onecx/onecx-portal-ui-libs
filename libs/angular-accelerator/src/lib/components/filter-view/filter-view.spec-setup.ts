import { ComponentFixture, TestBed } from '@angular/core/testing'
import { CommonModule } from '@angular/common'
import { FormsModule } from '@angular/forms'
import { TranslateModule } from '@ngx-translate/core'
import { provideTranslateTestingService } from '@onecx/angular-testing'
import { of } from 'rxjs'
import { ButtonModule } from '@openng/optimus-ui/button'
import { By } from '@angular/platform-browser'
import { Popover, PopoverModule } from '@openng/optimus-ui/popover'
import { TooltipModule } from '@openng/optimus-ui/tooltip'
import { OcxTooltipDirective } from '../../directives/tooltip.directive'
import { FilterViewComponent } from './filter-view.component'
import { ColumnType } from '../../model/column-type.model'
import type { DataTableColumn } from '../../model/data-table-column.model'
import { DataViewStateService } from '../../services/data-view-state.service'
import { PortalDialogService } from '../../services/portal-dialog.service'

export const COLUMN_A = { id: 'c1', nameKey: 'c1', columnType: ColumnType.STRING, filterable: true } as DataTableColumn

function configureFilterViewTestBed() {
  return TestBed.configureTestingModule({
    declarations: [FilterViewComponent],
    imports: [
      CommonModule,
      FormsModule,
      TranslateModule.forRoot(),
      ButtonModule,
      PopoverModule,
      TooltipModule,
      OcxTooltipDirective,
    ],
    providers: [
      provideTranslateTestingService({}),
      DataViewStateService,
      { provide: PortalDialogService, useValue: { openDialog: jest.fn().mockReturnValue(of(null)) } },
    ],
  }).compileComponents()
}

/** A fixture before its first change detection run, so no content (including the popover) has rendered yet. */
export async function createUnrenderedFilterView(): Promise<ComponentFixture<FilterViewComponent>> {
  await configureFilterViewTestBed()
  return TestBed.createComponent(FilterViewComponent)
}

/** Shared TestBed for the FilterView popup-trigger specs: real modules, real popover. */
export async function setupFilterView(columns: DataTableColumn[] = [COLUMN_A]) {
  const fixture = await createUnrenderedFilterView()
  fixture.componentRef.setInput('columns', columns)
  fixture.componentRef.setInput('filters', [])
  fixture.componentRef.setInput('templates', undefined)
  fixture.detectChanges()
  await fixture.whenStable()
  fixture.detectChanges()
  return fixture
}

/** The focusable inner button — the element that must carry the popup trigger semantics. */
export function triggerButton(fixture: ComponentFixture<FilterViewComponent>): HTMLButtonElement {
  return (fixture.nativeElement as HTMLElement).querySelector('#ocxFilterViewManage button') as HTMLButtonElement
}

export function panelOf(fixture: ComponentFixture<FilterViewComponent>): Popover | undefined {
  return fixture.debugElement.query(By.directive(Popover))?.componentInstance as Popover | undefined
}

export function panelCountOf(fixture: ComponentFixture<FilterViewComponent>): number {
  return fixture.debugElement.queryAll(By.directive(Popover)).length
}

/** Lets the async pipe, the popover motion and the reset effect all settle. */
export async function settle(fixture: ComponentFixture<FilterViewComponent>) {
  fixture.detectChanges()
  await fixture.whenStable()
  fixture.detectChanges()
}
