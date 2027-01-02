import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed'
import { Component } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { By } from '@angular/platform-browser'
import { provideRouter } from '@angular/router'
import { provideAppStateServiceMock, provideUserServiceMock } from '@onecx/angular-integration-interface/mocks'
import {
  ensureIntersectionObserverMockExists,
  PPaginatorHarness,
  provideTranslateTestingService,
  waitForDeferredViewsToBeRendered,
} from '@onecx/angular-testing'
import { DataTableHarness, DataViewHarness } from '../../../../testing'
import { AngularAcceleratorModule } from '../../angular-accelerator.module'
import { ColumnType } from '../../model/column-type.model'

vi.setConfig({ testTimeout: 60000, hookTimeout: 60000 })

const TRANSLATIONS = { en: { OCX_DATA_TABLE: { SHOWING: '{{first}} - {{last}} of {{totalRecords}}' } } }

@Component({
  standalone: false,
  template: `<ocx-data-view [data]="rows" [columns]="columns" layout="table" [pageSize]="10"></ocx-data-view>`,
})
class HostComponent {
  readonly columns = [{ id: 'name', nameKey: 'name', columnType: ColumnType.STRING }]
  readonly rows = Array.from({ length: 25 }, (_, index) => ({
    id: `id-${index + 1}`,
    name: `Person ${index + 1}`,
    imagePath: '/person.png',
  }))
}

async function render() {
  ensureIntersectionObserverMockExists()
  TestBed.configureTestingModule({
    declarations: [HostComponent],
    imports: [AngularAcceleratorModule],
    providers: [
      provideTranslateTestingService(TRANSLATIONS),
      provideUserServiceMock(),
      provideAppStateServiceMock(),
      provideRouter([]),
    ],
  })
  const fixture = TestBed.createComponent(HostComponent)
  await fixture.whenStable()
  const view = await TestbedHarnessEnvironment.loader(fixture).getHarness(DataViewHarness)
  const table = await view.getHarness(DataTableHarness)
  await waitForDeferredViewsToBeRendered(table)
  return { fixture, view }
}

async function pageReport(view: DataViewHarness) {
  return (await view.getHarness(PPaginatorHarness)).getCurrentPageReportText()
}

async function reportPageFromTable(fixture: ComponentFixture<HostComponent>, page: number) {
  fixture.debugElement.query(By.css('ocx-data-table')).triggerEventHandler('pageChanged', page)
  fixture.detectChanges()
  await fixture.whenStable()
}

describe('DataViewComponent paging state', () => {
  it('given no currentPageShowingKey, when the table renders, then the paginator shows the translated default report', async () => {
    const { view } = await render()

    expect(await pageReport(view)).toBe('1 - 10 of 25')
  })

  it('given 25 rows, when the table reports page 1, then the data view shows rows 11 to 20', async () => {
    const { fixture, view } = await render()

    await reportPageFromTable(fixture, 1)

    expect(await pageReport(view)).toBe('11 - 20 of 25')
  })
})
