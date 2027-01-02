import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed'
import { Component } from '@angular/core'
import { TestBed } from '@angular/core/testing'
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
  template: `<ocx-data-view [data]="rows" [columns]="columns" layout="table"></ocx-data-view>`,
})
class HostComponent {
  readonly columns = [{ id: 'name', nameKey: 'name', columnType: ColumnType.STRING }]
  readonly rows = Array.from({ length: 3 }, (_, index) => ({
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
  return view
}

describe('DataViewComponent paging report', () => {
  it('given no currentPageShowingKey, when the table renders, then the paginator shows the translated default report', async () => {
    const view = await render()
    const paginator = await view.getHarness(PPaginatorHarness)

    expect(await paginator.getCurrentPageReportText()).toBe('1 - 3 of 3')
  })
})
