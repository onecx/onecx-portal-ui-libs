import { LiveAnnouncer } from '@angular/cdk/a11y'
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed'
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { ChangeDetectionStrategy, Component, signal } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { NoopAnimationsModule } from '@angular/platform-browser/animations'
import { provideRouter } from '@angular/router'
import { SearchHeaderHarness } from '@onecx/angular-accelerator/testing'
import { CONFIG_KEY } from '@onecx/angular-integration-interface'
import {
  ConfigurationServiceMock,
  provideAppStateServiceMock,
  provideConfigurationServiceMock,
  provideUserServiceMock,
} from '@onecx/angular-integration-interface/mocks'
import { provideTranslateTestingService } from '@onecx/angular-testing'
import type { MockInstance } from 'vitest'
import { AngularAcceleratorOptimusModule } from '../angular-accelerator-optimus.module'
import { AngularAcceleratorModule } from '../angular-accelerator.module'
import type { Row } from '../components/data-table/data-table.component'
import { ColumnType } from '../model/column-type.model'
import type { DataTableColumn } from '../model/data-table-column.model'

const ROWS: Row[] = [
  { id: '1', name: 'alpha' },
  { id: '2', name: 'beta' },
  { id: '3', name: 'alpha' },
  { id: '4', name: 'gamma' },
]

@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    @if (searchHeader()) {
      <ocx-search-header
        header="Search"
        [loading]="loading()"
        [searchResultsCount]="count()"
        (searched)="loading.set(true)"
      ></ocx-search-header>
    }
    <ocx-interactive-data-view
      layout="table"
      [data]="rows()"
      [columns]="columns"
      [announceResults]="announceResults()"
    ></ocx-interactive-data-view>
    @if (secondDataView()) {
      <ocx-interactive-data-view layout="list" [data]="rows()" [columns]="columns"></ocx-interactive-data-view>
    }
  `,
})
class PageComponent {
  readonly searchHeader = signal(true)
  readonly secondDataView = signal(false)
  readonly loading = signal(false)
  readonly count = signal<number | null>(null)
  readonly rows = signal<Row[]>(ROWS)
  readonly announceResults = signal<boolean | undefined>(undefined)
  readonly columns: DataTableColumn[] = [{ id: 'name', nameKey: 'NAME', columnType: ColumnType.STRING }]
}

describe('Results announcement on a page', () => {
  let fixture: ComponentFixture<PageComponent>
  let page: PageComponent
  let announce: MockInstance<LiveAnnouncer['announce']>

  async function render(): Promise<void> {
    fixture.detectChanges()
    await fixture.whenStable()
  }

  async function clickSearch(): Promise<void> {
    const searchHeader = await TestbedHarnessEnvironment.loader(fixture).getHarness(SearchHeaderHarness)
    await searchHeader.clickSearchButton()
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [PageComponent],
      imports: [AngularAcceleratorModule, AngularAcceleratorOptimusModule, NoopAnimationsModule],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        provideAppStateServiceMock(),
        provideUserServiceMock(),
        provideConfigurationServiceMock(),
        provideTranslateTestingService({ en: require('../../../assets/i18n/en.json') }),
      ],
    }).compileComponents()
    await TestBed.inject(ConfigurationServiceMock).setProperty(CONFIG_KEY.ONECX_PORTAL_SEARCH_BUTTONS_REVERSED, 'false')
    announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue()
    fixture = TestBed.createComponent(PageComponent)
    page = fixture.componentInstance
  })

  afterEach(() => {
    announce.mockRestore()
  })

  it('given a search page with data, when it is loaded, then nothing is announced', async () => {
    page.count.set(ROWS.length)

    await render()

    expect(announce).not.toHaveBeenCalled()
  })

  it('given a search header with a result count, when a search delivers 2 rows, then only the search header announces them', async () => {
    page.count.set(ROWS.length)
    await render()

    await clickSearch()
    page.rows.set(ROWS.slice(0, 2))
    page.count.set(2)
    page.loading.set(false)
    await render()

    expect(announce.mock.calls).toEqual([['2 results found', 'polite']])
  })

  it('given a search header without a result count, when a search delivers 3 rows, then the data view announces them once', async () => {
    await render()

    await clickSearch()
    page.rows.set(ROWS.slice(0, 3))
    await render()

    expect(announce.mock.calls).toEqual([['3 Results Found']])
  })

  it('given two data views and a search header without a result count, when a search delivers new rows, then they are announced only once', async () => {
    page.secondDataView.set(true)
    await render()

    await clickSearch()
    page.rows.set(ROWS.slice(0, 3))
    await render()

    expect(announce).toHaveBeenCalledTimes(1)
  })

  it('given a data view without a search header, when 1 new row arrives, then the data view announces it', async () => {
    page.searchHeader.set(false)
    await render()

    page.rows.set(ROWS.slice(0, 1))
    await render()

    expect(announce.mock.calls).toEqual([['1 Results Found']])
  })

  it('given a data view with announceResults false and no search header, when new rows arrive, then nothing is announced', async () => {
    page.searchHeader.set(false)
    page.announceResults.set(false)
    await render()

    page.rows.set(ROWS.slice(0, 1))
    await render()

    expect(announce).not.toHaveBeenCalled()
  })
})
