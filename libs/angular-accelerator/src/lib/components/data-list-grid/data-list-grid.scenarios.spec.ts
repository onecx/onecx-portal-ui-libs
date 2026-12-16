import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { AppStateServiceMock, UserServiceMock } from '@onecx/angular-integration-interface/mocks'
import { firstValueFrom } from 'rxjs'
import { DataListGridHarness } from '../../../../testing/data-list-grid.harness'
import { ColumnType } from '../../model/column-type.model'
import { DataSortDirection } from '../../model/data-sort-direction'
import { DataViewComponent } from '../data-view/data-view.component'
import { DataListGridComponent } from './data-list-grid.component'
import { childGrid, rankColumn, setupDataListGridTests, stabilize } from './data-list-grid.spec-setup'

const rows = [
  { id: 'two', rank: 2 },
  { id: 'one', rank: 1 },
]

describe('DataListGridComponent public scenarios', () => {
  let fixture: ComponentFixture<DataListGridComponent>
  let grid: DataListGridComponent

  beforeEach(() => {
    setupDataListGridTests()
    fixture = TestBed.createComponent(DataListGridComponent)
    grid = fixture.componentInstance
  })

  it('given a page and page size from the host, when the user advances, then it emits the next page and page size', async () => {
    const pageChanged = jest.fn()
    const pageSizeChanged = jest.fn()
    grid.pageChanged.subscribe(pageChanged)
    grid.pageSizeChanged.subscribe(pageSizeChanged)
    fixture.componentRef.setInput('data', [...rows, { id: 'three', rank: 3 }])
    fixture.componentRef.setInput('page', 1)
    fixture.componentRef.setInput('pageSize', 1)
    await stabilize(fixture)

    const harness = await TestbedHarnessEnvironment.harnessForFixture(fixture, DataListGridHarness)
    const paginator = await harness.getPaginator()
    await (await paginator.getNextPageButton()).click()

    expect(pageChanged).toHaveBeenNthCalledWith(1, 1)
    expect(pageChanged).toHaveBeenLastCalledWith(2)
    expect(pageSizeChanged).toHaveBeenCalledWith(1)
  })

  it.each([
    { options: [25, 50], size: 25 },
    { options: [], size: 50 },
  ])(
    'given page sizes $options and no active size, when rendered, then it displays $size rows per page',
    async ({ options, size }) => {
      const stateChanged = jest.fn()
      const pageSizeChanged = jest.fn()
      grid.componentStateChanged.subscribe(stateChanged)
      grid.pageSizeChanged.subscribe(pageSizeChanged)
      grid.stateService.pageSize.set(undefined)
      fixture.componentRef.setInput('pageSizes', options)

      await stabilize(fixture)

      expect(stateChanged).toHaveBeenLastCalledWith({ activePage: 0, pageSize: size })
      expect(pageSizeChanged).not.toHaveBeenCalled()
    }
  )

  it('given a host sort field and direction, when rows arrive, then it displays them in that order', async () => {
    fixture.componentRef.setInput('columns', [rankColumn(ColumnType.NUMBER)])
    fixture.componentRef.setInput('sortField', 'rank')
    fixture.componentRef.setInput('sortDirection', DataSortDirection.ASCENDING)
    fixture.componentRef.setInput('data', rows)

    await stabilize(fixture)

    await expect(firstValueFrom(grid.displayedItems$)).resolves.toEqual([rows[1], rows[0]])
  })

  it.each([
    { required: undefined, allowed: true },
    { required: ['VIEW'], allowed: true },
    { required: ['VIEW', 'ADMIN'], allowed: false },
  ])(
    'given VIEW access, when view permission is $required, then view access is $allowed',
    async ({ required, allowed }) => {
      TestBed.inject(UserServiceMock).permissionsTopic$.publish(['VIEW'])
      fixture.componentRef.setInput('viewPermission', required)

      await stabilize(fixture)

      await expect(firstValueFrom(grid.hasViewPermission$)).resolves.toBe(allowed)
    }
  )

  it.each([
    { observed: false, setup: () => undefined },
    { observed: true, setup: observeParentActions },
  ])(
    'given a parent DataView with output subscribers=$observed, when the grid renders, then it recognises those action listeners',
    async ({ observed, setup }) => {
      const parent = TestBed.createComponent(DataViewComponent)
      setup(parent.componentInstance)

      await stabilize(parent)

      const child = childGrid(parent)
      expect([child.viewItemObserved, child.editItemObserved, child.deleteItemObserved]).toEqual([
        observed,
        observed,
        observed,
      ])
    }
  )

  it('given no current microfrontend, when resolving the fallback image, then it uses the local assets', () => {
    expect(grid.getFallbackImagePath()).toBe('./onecx-portal-lib/assets/images/placeholder.png')
  })

  it('given a configured fallback image and a microfrontend, when resolving the image, then it uses the remote assets', async () => {
    fixture.componentRef.setInput('fallbackImage', 'missing-photo.svg')
    TestBed.inject(AppStateServiceMock).currentMfe$.publish({
      mountPath: '/',
      baseHref: '/',
      shellName: 'portal',
      appId: 'catalog',
      productName: 'catalog',
      remoteBaseUrl: 'https://catalog.example',
    })

    await stabilize(fixture)

    await expect(firstValueFrom(grid.fallbackImagePath$)).resolves.toBe(
      'https://catalog.example/onecx-portal-lib/assets/images/missing-photo.svg'
    )
  })

  it.each([false, true])(
    'given a selected row with ready=%s, when building its grid menu, then the custom action follows the row fields',
    async (ready) => {
      fixture.componentRef.setInput('additionalActions', [
        {
          labelKey: 'Review',
          permission: 'REVIEW',
          actionEnabledField: 'ready',
          actionVisibleField: 'ready',
        },
      ])
      TestBed.inject(UserServiceMock).permissionsTopic$.publish(['REVIEW'])
      grid.setSelectedItem({ id: 'one', ready })

      await stabilize(fixture)

      await expect(firstValueFrom(grid.gridMenuItems$)).resolves.toEqual([
        expect.objectContaining({
          label: 'Review',
          disabled: !ready,
          visible: ready,
          automationId: ready ? 'data-grid-action-button' : 'data-grid-action-button-hidden',
        }),
      ])
    }
  )

  it('given a ready list row and a field-gated overflow action, when activated, then the action receives that row', async () => {
    const callback = jest.fn()
    const row = { id: 'one', rank: 1, ready: true }
    fixture.componentRef.setInput('additionalActions', [
      {
        labelKey: 'Review',
        permission: 'REVIEW',
        showAsOverflow: true,
        actionEnabledField: 'ready',
        actionVisibleField: 'ready',
        callback,
      },
    ])
    fixture.componentRef.setInput('columns', [rankColumn(ColumnType.NUMBER)])
    fixture.componentRef.setInput('data', [row])
    fixture.componentRef.setInput('layout', 'list')
    TestBed.inject(UserServiceMock).permissionsTopic$.publish(['REVIEW'])
    await stabilize(fixture)
    const harness = await TestbedHarnessEnvironment.harnessForFixture(fixture, DataListGridHarness)
    await harness.getDefaultListItems()

    await (await harness.getListOverflowMenuButton()).click()
    const [item] = await firstValueFrom(grid.overflowListMenuItems$)
    item.command?.({ item })

    expect(item).toMatchObject({ label: 'Review', visible: true, disabled: false })
    expect(callback).toHaveBeenCalledWith(row)
  })

  function observeParentActions(parent: DataViewComponent) {
    parent.viewItem.subscribe(jest.fn())
    parent.editItem.subscribe(jest.fn())
    parent.deleteItem.subscribe(jest.fn())
  }
})
