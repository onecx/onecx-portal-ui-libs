import { ComponentFixture, TestBed } from '@angular/core/testing'
import { By } from '@angular/platform-browser'
import { NoopAnimationsModule } from '@angular/platform-browser/animations'
import { provideRouter } from '@angular/router'
import { provideAppStateServiceMock, provideUserServiceMock } from '@onecx/angular-integration-interface/mocks'
import {
  ensureIntersectionObserverMockExists,
  ensureOriginMockExists,
  provideTranslateTestingService,
} from '@onecx/angular-testing'
import { TooltipStyle } from '@openng/optimus-ui/tooltip'
import { AngularAcceleratorOptimusModule } from '../../angular-accelerator-optimus.module'
import { AngularAcceleratorModule } from '../../angular-accelerator.module'
import { ColumnType } from '../../model/column-type.model'
import { DataViewStateService } from '../../services/data-view-state.service'
import { DataListGridComponent } from './data-list-grid.component'

export const rankColumn = (columnType: ColumnType) => ({ id: 'rank', nameKey: 'Rank', columnType })

export function setupDataListGridTests() {
  ensureOriginMockExists()
  ensureIntersectionObserverMockExists()
  TestBed.configureTestingModule({
    imports: [AngularAcceleratorModule, AngularAcceleratorOptimusModule, NoopAnimationsModule],
    providers: [
      provideRouter([]),
      provideTranslateTestingService({}),
      provideAppStateServiceMock(),
      provideUserServiceMock(),
      TooltipStyle,
      DataViewStateService,
    ],
  })
}

export function childGrid<T>(fixture: ComponentFixture<T>): DataListGridComponent {
  const grid = fixture.debugElement.query(By.directive(DataListGridComponent))
  return grid.injector.get(DataListGridComponent)
}

export async function stabilize<T>(fixture: ComponentFixture<T>) {
  fixture.detectChanges()
  await fixture.whenStable()
}
