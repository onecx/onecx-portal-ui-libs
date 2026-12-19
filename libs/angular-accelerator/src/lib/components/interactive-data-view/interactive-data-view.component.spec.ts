import { CommonModule } from '@angular/common'
import { FormsModule } from '@angular/forms'
import { By } from '@angular/platform-browser'
import { TestBed, ComponentFixture } from '@angular/core/testing'
import { Component, TemplateRef } from '@angular/core'
import { provideTranslateTestingService, expectNoAxeViolations } from '@onecx/angular-testing'
import { TranslateModule } from '@ngx-translate/core'
import { SlotService } from '@onecx/angular-remote-components'
import { BehaviorSubject } from 'rxjs'
import { PrimeTemplate } from '@openng/optimus-ui/api'
import { InteractiveDataViewComponent } from './interactive-data-view.component'
import { CustomGroupColumnSelectorComponent } from '../custom-group-column-selector/custom-group-column-selector.component'
import { AngularAcceleratorOptimusModule } from '../../angular-accelerator-optimus.module'
import { OcxTooltipDirective } from '../../directives/tooltip.directive'
import { DataViewStateService } from '../../services/data-view-state.service'
import { DataSortDirection } from '../../model/data-sort-direction'
import * as loggerUtils from '../../utils/logger.utils'
import { provideHttpClient } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { provideRouter } from '@angular/router'
import {
  provideAppStateServiceMock,
  provideUserServiceMock,
  UserServiceMock,
} from '@onecx/angular-integration-interface/mocks'
import { AngularAcceleratorModule } from '../../angular-accelerator.module'
import { ColumnType } from '../../model/column-type.model'
import { FilterViewComponent } from '../filter-view/filter-view.component'
import { expectInstanceScopedIds, INSTANCE_ID_AXE_RULES } from '../../../../testing/instance-scoped-id'
import { InteractiveDataViewHarness } from '../../../../testing/interactive-data-view.harness'
import { FilterViewHarness } from '../../../../testing/filter-view.harness'
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed'

describe('InteractiveDataViewComponent (class logic)', () => {
  /**
   * Direct instantiation without fixture to control ngOnInit timing and avoid race conditions
   * with async slot service checks and combineLatest streams during initialization.
   * It tests pure class logic in isolation from template bindings and DOM.
   */
  const setInputSignal = <T>(obj: any, prop: string, value: T) => {
    Object.defineProperty(obj, prop, {
      value: () => value,
      writable: true,
      configurable: true,
    })
  }

  // Mocks the component logger so warn assertions target it instead of the console directly
  const mockLoggerWarn = (): jest.Mock => {
    const loggerWarnSpy = jest.fn()
    jest.spyOn(loggerUtils, 'createLogger').mockReturnValue({
      debug: jest.fn() as any,
      info: jest.fn() as any,
      warn: loggerWarnSpy as any,
      error: jest.fn() as any,
    })
    return loggerWarnSpy
  }

  const createComponent = (slotDefined = true) => {
    const slotService = {
      isSomeComponentDefinedForSlot: jest.fn(() => new BehaviorSubject<boolean>(slotDefined).asObservable()),
    } as unknown as SlotService

    TestBed.configureTestingModule({
      providers: [{ provide: SlotService, useValue: slotService }, DataViewStateService],
    })

    const component = TestBed.runInInjectionContext(() => new InteractiveDataViewComponent())
    return { component, slotService }
  }

  const createComponentWithFixture = (slotDefined = true) => {
    const slotService = {
      isSomeComponentDefinedForSlot: jest.fn(() => new BehaviorSubject<boolean>(slotDefined).asObservable()),
    } as unknown as SlotService

    TestBed.configureTestingModule({
      declarations: [InteractiveDataViewComponent],
      providers: [{ provide: SlotService, useValue: slotService }, DataViewStateService],
    })

    const fixture = TestBed.createComponent(InteractiveDataViewComponent)
    fixture.detectChanges()
    return { fixture, component: fixture.componentInstance, slotService }
  }

  it('should have no axe violations', async () => {
    const { fixture } = createComponentWithFixture()
    await expectNoAxeViolations(fixture.nativeElement)
  })

  describe('DataViewStateService provider factory', () => {
    const createSlotServiceMock = () =>
      ({
        isSomeComponentDefinedForSlot: jest.fn(() => new BehaviorSubject<boolean>(true).asObservable()),
      }) as unknown as SlotService

    it('should reuse parent DataViewStateService when it exists', () => {
      TestBed.resetTestingModule()

      TestBed.configureTestingModule({
        declarations: [InteractiveDataViewComponent],
        providers: [{ provide: SlotService, useValue: createSlotServiceMock() }, DataViewStateService],
      })

      const stateService = TestBed.inject(DataViewStateService)
      const fixture = TestBed.createComponent(InteractiveDataViewComponent)
      const componentService = fixture.debugElement.injector.get(DataViewStateService)

      expect(componentService).toBe(stateService)
    })

    it('should create a local DataViewStateService when parent service does not exist', async () => {
      TestBed.resetTestingModule()

      await TestBed.configureTestingModule({
        declarations: [InteractiveDataViewComponent],
        providers: [{ provide: SlotService, useValue: createSlotServiceMock() }],
      }).compileComponents()

      const localFixture = TestBed.createComponent(InteractiveDataViewComponent)
      const localService = localFixture.debugElement.injector.get(DataViewStateService)

      expect(TestBed.inject(DataViewStateService, null)).toBeNull()
      expect(localService).toBeTruthy()
      localFixture.componentInstance.stateService.activePage.set(2)
      expect(localService.activePage()).toBe(2)
    })
  })

  describe('service state management', () => {
    it('should update layout in service when layout signal is changed', () => {
      const { component } = createComponent(false)

      component.layout = 'grid'

      expect((component as any).stateService.layout()).toBe('grid')
    })

    it('should update filters in service when filters signal is changed', () => {
      const { component } = createComponent(true)

      const testFilters = [{ columnId: 'c1', filterType: 'stringContains', value: 'x' } as any]
      component.stateService.filters.set(testFilters)

      expect(component.stateService.filters()).toEqual(testFilters)
    })

    it('should update pageSize in service when pageSize signal is changed', () => {
      const { component } = createComponent(true)

      component.stateService.pageSize.set(25)

      expect(component.stateService.pageSize()).toBe(25)
    })

    it('should update page in service when page signal is changed', () => {
      const { component } = createComponent(true)

      component.stateService.activePage.set(2)

      expect(component.stateService.activePage()).toBe(2)
    })

    it('should update expandedRows in service when expandedRows signal is changed', () => {
      const { component } = createComponent(true)

      const expandedRows = ['row-1', 'row-2']
      component.expandedRows = expandedRows

      expect((component as any).stateService.expandedRows()).toEqual(expandedRows)
    })

    it('should set additionalActions via input setter', () => {
      const { component } = createComponent(true)

      const actions = [{ id: 'a1' } as any]
      component.additionalActions = actions

      expect(component.stateService.additionalActions()).toEqual(actions)
    })

    it('should set frozenActionColumn via input setter', () => {
      const { component } = createComponent(true)

      component.frozenActionColumn = true
      expect(component.stateService.actionColumnConfigFrozen()).toBe(true)

      component.frozenActionColumn = false
      expect(component.stateService.actionColumnConfigFrozen()).toBe(false)
    })

    it('should set actionColumnPosition via input setter', () => {
      const { component } = createComponent(true)

      component.actionColumnPosition = 'left'
      expect(component.stateService.actionColumnConfigPosition()).toBe('left')

      component.actionColumnPosition = 'right'
      expect(component.stateService.actionColumnConfigPosition()).toBe('right')
    })
  })

  describe('group selection + layout interactions', () => {
    it('should keep selectedGroupKey unchanged via service signal', () => {
      const { component } = createComponent(false)

      setInputSignal(component, 'columns', [{ id: 'c1', nameKey: 'some-group' } as any])
      component.selectedGroupKey = 'not-present'
      setInputSignal(component, 'customGroupKey', 'custom')

      expect((component as any).stateService.activeColumnGroupKey()).toBe('not-present')
    })

    it('should trigger subscription when groupSelectionChanged is called', () => {
      const { component } = createComponent(true)

      setInputSignal(component, 'columns', [{ id: 'c1', nameKey: 'G', predefinedGroupKeys: [] } as any])
      component.displayedColumnKeys.set(['c1'])
      setInputSignal(component, 'defaultGroupKey', 'test-default')

      component.triggerGroupSelectionChanged(undefined)

      // Should use defaultGroupKey as fallback
      expect((component as any).stateService.activeColumnGroupKey()).toBe('test-default')
    })

    it('should not clear selectedGroupKey on layout change when selectedGroupKey matches a column nameKey', () => {
      const { component } = createComponent(true)

      setInputSignal(component, 'columns', [{ id: 'c1', nameKey: 'some-group', predefinedGroupKeys: [] } as any])
      component.stateService.activeColumnGroupKey.set('some-group')
      setInputSignal(component, 'customGroupKey', 'custom')

      component.dataViewLayoutChange.emit('grid')

      expect(component.stateService.activeColumnGroupKey()).toBe('some-group')
    })

    it('should not clear selectedGroupKey on layout change when selectedGroupKey equals customGroupKey', () => {
      const { component } = createComponent(true)

      setInputSignal(component, 'columns', [{ id: 'c1', nameKey: 'some-group', predefinedGroupKeys: [] } as any])
      setInputSignal(component, 'customGroupKey', 'custom')
      component.selectedGroupKey = 'custom'

      component.layout = 'grid'
      TestBed.tick()

      expect((component as any).stateService.activeColumnGroupKey()).toBe('custom')
    })

    it('should update column group selection state when groupSelectionChangedSlotEmitter emits undefined', () => {
      const { component } = createComponent(true)
      const emitSpy = jest.spyOn(component.displayedColumnKeysChange, 'emit')

      component.columns = [{ id: 'c1', nameKey: 'G', predefinedGroupKeys: [] } as any]
      component.displayedColumnKeys.set(['c1'])
      setInputSignal(component, 'defaultGroupKey', 'dg')
      component.stateService.activeColumnGroupKey.set('sg')

      component.triggerGroupSelectionChanged(undefined)

      // When `undefined` is passed, it uses current selectedGroupKey ('sg') as fallback
      expect(component.displayedColumnKeys()).toEqual(['c1'])
      expect(component.stateService.activeColumnGroupKey()).toBe('sg')
      // Effect emission happens async
      TestBed.tick()
      expect(emitSpy).toHaveBeenCalledWith(['c1'])
    })

    it('should clear selectedGroupKey on layout change when column group defined and selection is invalid', () => {
      const { component } = createComponent(true)

      setInputSignal(component, 'columns', [{ id: 'c1', nameKey: 'some-group', predefinedGroupKeys: [] } as any])
      component.selectedGroupKey = 'not-present'
      setInputSignal(component, 'customGroupKey', 'custom')

      component.layout = 'grid'
      TestBed.tick()

      expect((component as any).stateService.activeColumnGroupKey()).toBeUndefined()
    })

    it('should not clear selectedGroupKey when columnGroupComponentDefined is false', () => {
      const { component } = createComponent(false)

      setInputSignal(component, 'columns', [{ id: 'c1', nameKey: 'some-group', predefinedGroupKeys: [] } as any])
      component.selectedGroupKey = 'not-present'
      setInputSignal(component, 'customGroupKey', 'custom')

      component.layout = 'grid'
      TestBed.tick()

      expect((component as any).stateService.activeColumnGroupKey()).toBe('not-present')
    })

    it('should not clear selectedGroupKey when currentLayout is undefined', () => {
      const { component } = createComponent(true)

      setInputSignal(component, 'columns', [{ id: 'c1', nameKey: 'some-group', predefinedGroupKeys: [] } as any])
      component.selectedGroupKey = 'not-present'
      setInputSignal(component, 'customGroupKey', 'custom')

      component.layout = undefined as any
      TestBed.tick()

      expect((component as any).stateService.activeColumnGroupKey()).toBeUndefined()
    })

    it('should not clear selectedGroupKey when currentLayout is set but columnGroupComponentDefined becomes false', () => {
      const { component } = createComponent(true)

      setInputSignal(component, 'columns', [{ id: 'c1', nameKey: 'some-group', predefinedGroupKeys: [] } as any])
      component.selectedGroupKey = 'invalid-key'
      setInputSignal(component, 'customGroupKey', 'custom')

      component.layout = 'grid'
      TestBed.tick()

      expect((component as any).stateService.activeColumnGroupKey()).toBeUndefined()
    })

    it('should initialize displayedColumnKeys when defaultGroupKey equals customGroupKey', () => {
      const { component } = createComponent(true)

      setInputSignal(component, 'columns', [{ id: 'a', nameKey: 'A', predefinedGroupKeys: ['g1'] } as any])
      setInputSignal(component, 'customGroupKey', 'custom')
      setInputSignal(component, 'defaultGroupKey', 'custom')

      component.ngOnInit()
      TestBed.tick()

      expect(component.displayedColumnKeys()).toEqual([])
      expect((component as any).stateService.activeColumnGroupKey()).toBe('custom')
    })

    it('should keep displayedColumnKeys empty when defaultGroupKey is empty', () => {
      const { component } = createComponent(true)

      setInputSignal(component, 'columns', [{ id: 'a', nameKey: 'A', predefinedGroupKeys: ['g1'] } as any])
      setInputSignal(component, 'defaultGroupKey', '')

      component.ngOnInit()
      TestBed.tick()

      expect(component.displayedColumnKeys()).toEqual([])
      expect((component as any).stateService.activeColumnGroupKey()).toBeUndefined()
    })

    it('should set displayedColumnKeys from predefinedGroupKeys when defaultGroupKey is set and not customGroupKey', () => {
      const { fixture, component } = createComponentWithFixture(true)

      fixture.componentRef.setInput('columns', [
        { id: 'b', nameKey: 'B', predefinedGroupKeys: ['g2'] },
        { id: 'c', nameKey: 'C', predefinedGroupKeys: ['g2'] },
      ] as any)
      fixture.componentRef.setInput('defaultGroupKey', 'g2')
      component.ngOnInit()
      fixture.detectChanges()

      expect(component.displayedColumnKeys()).toEqual(['b', 'c'])
    })

    it('should offer only the active (displayed) columns to the Filter View', () => {
      const { fixture, component } = createComponentWithFixture(true)

      // `b` and `c` belong to the active group; `a` is available but not active.
      fixture.componentRef.setInput('columns', [
        { id: 'a', nameKey: 'A', predefinedGroupKeys: ['other'] } as any,
        { id: 'b', nameKey: 'B', predefinedGroupKeys: ['g2'] } as any,
        { id: 'c', nameKey: 'C', predefinedGroupKeys: ['g2'] } as any,
      ])
      fixture.componentRef.setInput('defaultGroupKey', 'g2')
      component.ngOnInit()
      fixture.detectChanges()

      expect(component.activeOrAllColumns().map((c) => c.id)).toEqual(['b', 'c'])
    })

    it('should offer no columns when a configured column group has no active columns', () => {
      const { fixture, component } = createComponentWithFixture(true)

      fixture.componentRef.setInput('columns', [
        { id: 'a', nameKey: 'A', predefinedGroupKeys: ['g2'] } as any,
        { id: 'b', nameKey: 'B', predefinedGroupKeys: ['g2'] } as any,
      ])
      fixture.componentRef.setInput('defaultGroupKey', 'g2')
      component.ngOnInit()
      fixture.detectChanges()

      component.displayedColumnKeys.set([])

      expect(component.activeOrAllColumns()).toEqual([])
    })

    it('should fall back to all available columns for the Filter View when no column is active', () => {
      const { component } = createComponent(true)

      // Set columns through the real `@Input() set columns` setter so the available
      // columns signal is populated (a signal-shaped replacement would skip it).
      component.columns = [
        { id: 'a', nameKey: 'A', predefinedGroupKeys: ['g1'] } as any,
        { id: 'b', nameKey: 'B', predefinedGroupKeys: ['g1'] } as any,
      ]
      setInputSignal(component, 'defaultGroupKey', '')

      component.ngOnInit()
      TestBed.tick()

      // displayedColumnKeys stays empty (no defaultGroupKey) -> the full set is offered.
      expect(component.displayedColumnKeys()).toEqual([])
      expect(component.activeOrAllColumns().map((c) => c.id)).toEqual(['a', 'b'])
    })

    it('should initialize displayedColumnKeys from defaultGroupKey', () => {
      const { fixture, component } = createComponentWithFixture(true)

      // Set up columns where nameKey matches the defaultGroupKey to avoid the layout effect clearing it
      fixture.componentRef.setInput('columns', [
        { id: 'a', nameKey: 'g1', predefinedGroupKeys: ['g1'] } as any,
        { id: 'b', nameKey: 'g2', predefinedGroupKeys: ['g2'] } as any,
      ])
      fixture.componentRef.setInput('defaultGroupKey', 'g1')
      fixture.componentRef.setInput('customGroupKey', 'custom')

      component.ngOnInit()
      TestBed.tick()

      expect((component as any).stateService.activeColumnGroupKey()).toBe('g1')
      expect(component.displayedColumnKeys()).toEqual(['a'])
    })

    it('should update displayedColumnKeys and selectedGroupKey on column group selection change', () => {
      const { fixture, component } = createComponentWithFixture(true)

      // Set columns so the layout effect doesn't clear selectedGroupKey
      fixture.componentRef.setInput('columns', [
        { id: 'a', nameKey: 'g1', predefinedGroupKeys: ['g1'] } as any,
        { id: 'b', nameKey: 'g2', predefinedGroupKeys: ['g2'] } as any,
      ])
      fixture.componentRef.setInput('customGroupKey', 'custom')
      component.onColumnGroupSelectionChange({
        groupKey: 'g1',
        activeColumns: [{ id: 'a' } as any, { id: 'b' } as any],
      } as any)
      TestBed.tick()

      expect((component as any).stateService.activeColumnGroupKey()).toBe('g1')
      expect(component.displayedColumnKeys()).toEqual(['a', 'b'])
    })

    it('should update displayedColumnKeys and set selectedGroupKey to customGroupKey on column selection change', () => {
      const { fixture, component } = createComponentWithFixture(true)
      fixture.componentRef.setInput('customGroupKey', 'custom')

      component.onColumnSelectionChange({ activeColumns: [{ id: 'x' } as any] } as any)
      TestBed.tick()

      expect((component as any).stateService.activeColumnGroupKey()).toBe('custom')
      expect(component.displayedColumnKeys()).toEqual(['x'])
    })
  })

  describe('reactive streams (signals)', () => {
    it('should update displayedColumnKeys when displayedColumnKeys model is set', () => {
      const { fixture, component } = createComponentWithFixture(true)

      fixture.componentRef.setInput('displayedColumnKeys', ['a', 'b'])

      expect(component.displayedColumnKeys()).toEqual(['a', 'b'])
    })

    it('should initialize displayedColumns and map keys to columns', () => {
      const { fixture, component } = createComponentWithFixture(true)

      const c1 = { id: 'c1', nameKey: 'C1' } as any
      const c2 = { id: 'c2', nameKey: 'C2' } as any
      fixture.componentRef.setInput('columns', [c1, c2])
      component.ngOnInit()

      component.displayedColumnKeys.set(['c2', 'missing', 'c1'])

      TestBed.tick()

      // displayedColumns is a computed signal that filters out missing keys
      expect(component.displayedColumns()).toEqual([c2, c1])
    })

    it('should reflect selectedGroupKey through signal', () => {
      const { component } = createComponent(true)

      component.selectedGroupKey = 'g1'
      expect((component as any).stateService.activeColumnGroupKey()).toBe('g1')
    })
  })

  describe('inputs + setters', () => {
    it('should not set groupSelectionNoGroupSelectedKey when already set', () => {
      const { component } = createComponent(true)

      setInputSignal(component, 'groupSelectionNoGroupSelectedKey', 'ALREADY_SET')
      component.ngOnInit()

      expect(component.groupSelectionNoGroupSelectedKey()).toBe('ALREADY_SET')
    })

    it('should update data when data input setter is called', () => {
      const { component } = createComponent(true)

      const data = [{ id: '1' } as any]
      component.data = data

      expect((component as any).stateService.data()).toBe(data)
    })

    it('should update selectedRows input without side effects', () => {
      const { component } = createComponent(true)

      const rows = [{ id: 'r1' } as any]
      component.selectedRows = rows

      expect((component as any).stateService.selectedRows()).toBe(rows as any)
    })

    it('should cover Input defaults (selectDisplayedChips, sortStates, pageSizes, fallbackImage)', () => {
      const { component } = createComponent(true)

      expect(component.fallbackImage()).toBe('placeholder.png')
      expect(component.pageSizes()).toEqual([10, 25, 50])
      expect(component.sortStates()).toEqual(['ASCENDING', 'DESCENDING', 'NONE'] as any)

      const f1 = { columnId: 'c1' } as any
      const f2 = { columnId: 'c2' } as any
      const f3 = { columnId: 'c3' } as any
      const f4 = { columnId: 'c4' } as any

      // should return limited list (implementation uses limit(..., 3, { reverse: true }))
      const selected = component.selectDisplayedChips()([f1, f2, f3, f4], [])
      expect(selected.length).toBe(3)
      expect(selected).toEqual([f4, f3, f2])

      // templates is now a contentChildren signal
      expect(component.templates()).toBeDefined()
    })

    it('should map displayedColumnKeys to existing columns via displayedColumns computed signal', () => {
      const { fixture, component } = createComponentWithFixture(true)

      const c1 = { id: 'c1', nameKey: 'C1' } as any
      const c2 = { id: 'c2', nameKey: 'C2' } as any
      fixture.componentRef.setInput('columns', [c1, c2])
      fixture.componentRef.setInput('displayedColumnKeys', ['c2', 'missing', 'c1'])

      TestBed.tick()

      expect(component.displayedColumns()).toEqual([c2, c1])
    })

    it('should set listGridPaginator and tablePaginator via paginator setter', () => {
      const { component } = createComponent(true)

      component.listGridPaginator = false
      component.tablePaginator = false

      component.paginator = true

      expect((component as any).stateService.listGridPaginator()).toBe(true)
      expect((component as any).stateService.tablePaginator()).toBe(true)
    })

    it('should update displayedColumns setter and sync displayedColumnKeys', () => {
      const { fixture, component } = createComponentWithFixture(true)

      const c1 = { id: 'c1', nameKey: 'C1' } as any
      const c2 = { id: 'c2', nameKey: 'C2' } as any
      fixture.componentRef.setInput('columns', [c1, c2])

      component.displayedColumnKeys.set(['c1', 'c2'])
      fixture.detectChanges()

      expect(component.displayedColumns()).toEqual([c1, c2])
      expect(component.displayedColumnKeys()).toEqual(['c1', 'c2'])
    })

    it('should have correct default value for groupSelectionNoGroupSelectedKey', () => {
      const { component } = createComponent(true)

      expect(component.groupSelectionNoGroupSelectedKey()).toBe('OCX_INTERACTIVE_DATA_VIEW.NO_GROUP_SELECTED')
    })
  })

  describe('column group selector dialog configuration', () => {
    it('should default resizableColumnGroupSelectorDialog to true', () => {
      const { component } = createComponent(true)
      expect(component.resizableColumnGroupSelectorDialog()).toBe(true)
    })

    it('should default restoreColumnGroupSelectorOrder to false', () => {
      const { component } = createComponent(true)
      expect(component.restoreColumnGroupSelectorOrder()).toBe(false)
    })

    it('should default draggableColumnGroupSelectorDialog to true independently of resizing', () => {
      const { component } = createComponent(true)
      expect(component.draggableColumnGroupSelectorDialog()).toBe(true)
      expect(component.resizableColumnGroupSelectorDialog()).toBe(true)
    })

    // The hosted selector only renders in the 'table' layout, so the fixture must switch to it.
    // The selector (standalone: false) plus its own template dependencies are declared/imported so
    // the child instance can be inspected; the other ocx-* children in the IDV template only emit
    // non-fatal "unknown element" warnings and do not affect the assertion.
    const createTableLayoutFixture = (): ComponentFixture<InteractiveDataViewComponent> => {
      const slotService = {
        isSomeComponentDefinedForSlot: jest.fn(() => new BehaviorSubject<boolean>(true).asObservable()),
      } as unknown as SlotService

      TestBed.configureTestingModule({
        declarations: [InteractiveDataViewComponent, CustomGroupColumnSelectorComponent],
        imports: [
          CommonModule,
          AngularAcceleratorOptimusModule,
          FormsModule,
          TranslateModule.forRoot(),
          OcxTooltipDirective,
        ],
        providers: [
          { provide: SlotService, useValue: slotService },
          DataViewStateService,
          provideTranslateTestingService({}),
        ],
      })

      const fixture = TestBed.createComponent(InteractiveDataViewComponent)

      fixture.componentRef.setInput('layout', 'table')
      return fixture
    }

    const querySelectorChild = (
      fixture: ComponentFixture<InteractiveDataViewComponent>
    ): CustomGroupColumnSelectorComponent => {
      const selectorDebugElement = fixture.debugElement.query(By.css('ocx-custom-group-column-selector'))
      expect(selectorDebugElement).toBeTruthy()
      return selectorDebugElement.componentInstance as CustomGroupColumnSelectorComponent
    }

    it('should forward the default dialog settings to the hosted column selector', () => {
      const fixture = createTableLayoutFixture()
      fixture.detectChanges()

      const selector = querySelectorChild(fixture)
      expect(selector.draggableColumnGroupSelectorDialog()).toBe(true)
      expect(selector.resizableColumnGroupSelectorDialog()).toBe(true)
      expect(selector.restoreColumnGroupSelectorOrder()).toBe(false)
    })

    it('should forward custom dialog settings to the hosted column selector', () => {
      const fixture = createTableLayoutFixture()
      fixture.componentRef.setInput('draggableColumnGroupSelectorDialog', false)
      fixture.componentRef.setInput('resizableColumnGroupSelectorDialog', true)
      fixture.componentRef.setInput('restoreColumnGroupSelectorOrder', true)
      fixture.detectChanges()

      const selector = querySelectorChild(fixture)
      expect(selector.draggableColumnGroupSelectorDialog()).toBe(false)
      expect(selector.resizableColumnGroupSelectorDialog()).toBe(true)
      expect(selector.restoreColumnGroupSelectorOrder()).toBe(true)
    })
  })

  describe('wiring and event forwarding (EventEmitters)', () => {
    it('should not forward delete/view/edit when not observed', () => {
      const { component } = createComponent(true)

      const deleteEmitSpy = jest.spyOn(component.deleteItem, 'emit')
      const viewEmitSpy = jest.spyOn(component.viewItem, 'emit')
      const editEmitSpy = jest.spyOn(component.editItem, 'emit')

      const element = { id: 'x' } as any

      component.onDeleteElement(element)
      component.onViewElement(element)
      component.onEditElement(element)

      expect(deleteEmitSpy).not.toHaveBeenCalled()
      expect(viewEmitSpy).not.toHaveBeenCalled()
      expect(editEmitSpy).not.toHaveBeenCalled()
    })

    it('should forward row selection only when selectionChanged is observed', () => {
      const { component } = createComponent(true)

      const emitSpy = jest.spyOn(component.selectionChanged, 'emit')
      const rows = [{ id: 'r1' } as any]

      component.onRowSelectionChange(rows as any)
      expect(emitSpy).not.toHaveBeenCalled()

      component.selectionChanged.subscribe(jest.fn())
      component.onRowSelectionChange(rows as any)
      expect(emitSpy).toHaveBeenCalledWith(rows)
    })
  })

  describe('public handlers', () => {
    it('should update sort fields in service when onSortChange is called', () => {
      const { fixture, component } = createComponentWithFixture(true)
      fixture.componentRef.setInput('sortStates', 'ASCENDING' as any)
      fixture.componentRef.setInput('sortColumn', 'old')

      component.onSortChange('new')
      TestBed.tick()
      expect(component.stateService.sortColumn()).toBe('new')

      component.onSortDirectionChange('DESCENDING' as any)
      TestBed.tick()
      expect(component.stateService.sortDirection()).toBe('DESCENDING')
    })

    it('should update layout in service when onDataViewLayoutChange is called', () => {
      const { component } = createComponent(true)
      component.onDataViewLayoutChange('list')
      TestBed.tick()
      expect((component as any).stateService.layout()).toBe('list')
    })

    it('should update paging state in service when onPageChange is called', () => {
      const { component } = createComponent(true)

      component.onPageChange(2)
      expect(component.stateService.activePage()).toBe(2)

      component.onPageSizeChange(25)
      expect(component.stateService.pageSize()).toBe(25)
    })

    it('should update filters in service when filtering is called', () => {
      const { component } = createComponent(true)
      const filters = [{ columnId: 'c1', filterType: 'stringContains', value: 'x' } as any]

      component.filtering(filters)
      TestBed.tick()

      expect(component.stateService.filters()).toEqual(filters)
    })

    it('should update sorting fields in service when sorting is called', () => {
      const { component } = createComponent(true)
      const event = { sortColumn: 'c1', sortDirection: 'DESCENDING' } as any

      component.sorting(event)
      TestBed.tick()

      expect(component.stateService.sortColumn()).toBe('c1')
      expect(component.stateService.sortDirection()).toBe('DESCENDING')
    })
  })

  describe('template computed signals', () => {
    it('should return childTableCell when no Optimus template is defined', () => {
      const { component } = createComponent(true)

      const mockTemplate = {} as TemplateRef<any>
      setInputSignal(component, 'childTableCell', mockTemplate)
      setInputSignal(component, 'templates', [])

      expect(component._tableCell()).toBe(mockTemplate)
    })

    it('should return Optimus template when defined for tableCell', () => {
      const { component } = createComponent(true)

      const mockPrimeTemplate = {} as TemplateRef<any>
      const primeTemplateWrapper = {
        getType: () => 'tableCell',
        template: mockPrimeTemplate,
      } as PrimeTemplate

      setInputSignal(component, 'templates', [primeTemplateWrapper])

      expect(component.optimusTableCell()).toBe(mockPrimeTemplate)
      expect(component._tableCell()).toBe(mockPrimeTemplate)
    })

    it('should return Optimus template when defined for columnHeader', () => {
      const { component } = createComponent(true)

      const mockPrimeTemplate = {} as TemplateRef<any>
      const primeTemplateWrapper = {
        getType: () => 'columnHeader',
        template: mockPrimeTemplate,
      } as PrimeTemplate

      setInputSignal(component, 'templates', [primeTemplateWrapper])

      expect(component.optimusColumnHeader()).toBe(mockPrimeTemplate)
      expect(component._columnHeader()).toBe(mockPrimeTemplate)
    })

    it('should prioritize Optimus template over childContent for dateTableCell', () => {
      const { component } = createComponent(true)

      const childTemplate = {} as TemplateRef<any>
      const primeTemplate = {} as TemplateRef<any>
      const primeTemplateWrapper = {
        getType: () => 'dateTableCell',
        template: primeTemplate,
      } as PrimeTemplate

      setInputSignal(component, 'childDateTableCell', childTemplate)
      setInputSignal(component, 'templates', [primeTemplateWrapper])

      expect(component._dateTableCell()).toBe(primeTemplate)
    })

    it('should return undefined when no template is defined for gridItem', () => {
      const { component } = createComponent(true)

      setInputSignal(component, 'childGridItem', undefined)
      setInputSignal(component, 'templates', [])

      expect(component._gridItem()).toBeUndefined()
    })

    it('should handle multiple template types and return correct ones', () => {
      const { component } = createComponent(true)

      const gridItemTemplate = {} as TemplateRef<any>
      const listItemTemplate = {} as TemplateRef<any>

      const templates = [
        { getType: () => 'gridItem', template: gridItemTemplate } as PrimeTemplate,
        { getType: () => 'listItem', template: listItemTemplate } as PrimeTemplate,
      ]

      setInputSignal(component, 'templates', templates)

      expect(component.optimusGridItem()).toBe(gridItemTemplate)
      expect(component.optimusListItem()).toBe(listItemTemplate)
      expect(component._gridItem()).toBe(gridItemTemplate)
      expect(component._listItem()).toBe(listItemTemplate)
    })

    it('should handle all table cell types with Optimus template prioritization', () => {
      const { component } = createComponent(true)

      const relativeDateTableCellTemplate = {} as TemplateRef<any>
      const translationKeyTableCellTemplate = {} as TemplateRef<any>
      const stringTableCellTemplate = {} as TemplateRef<any>
      const numberTableCellTemplate = {} as TemplateRef<any>

      const templates = [
        { getType: () => 'relativeDateTableCell', template: relativeDateTableCellTemplate } as PrimeTemplate,
        { getType: () => 'translationKeyTableCell', template: translationKeyTableCellTemplate } as PrimeTemplate,
        { getType: () => 'stringTableCell', template: stringTableCellTemplate } as PrimeTemplate,
        { getType: () => 'numberTableCell', template: numberTableCellTemplate } as PrimeTemplate,
      ]

      setInputSignal(component, 'templates', templates)

      expect(component._relativeDateTableCell()).toBe(relativeDateTableCellTemplate)
      expect(component._translationKeyTableCell()).toBe(translationKeyTableCellTemplate)
      expect(component._stringTableCell()).toBe(stringTableCellTemplate)
      expect(component._numberTableCell()).toBe(numberTableCellTemplate)
    })

    it('should handle list value templates with Optimus template prioritization', () => {
      const { component } = createComponent(true)

      const listValueTemplate = {} as TemplateRef<any>
      const translationKeyListValueTemplate = {} as TemplateRef<any>
      const numberListValueTemplate = {} as TemplateRef<any>
      const relativeDateListValueTemplate = {} as TemplateRef<any>
      const stringListValueTemplate = {} as TemplateRef<any>
      const dateListValueTemplate = {} as TemplateRef<any>

      const templates = [
        { getType: () => 'listValue', template: listValueTemplate } as PrimeTemplate,
        { getType: () => 'translationKeyListValue', template: translationKeyListValueTemplate } as PrimeTemplate,
        { getType: () => 'numberListValue', template: numberListValueTemplate } as PrimeTemplate,
        { getType: () => 'relativeDateListValue', template: relativeDateListValueTemplate } as PrimeTemplate,
        { getType: () => 'stringListValue', template: stringListValueTemplate } as PrimeTemplate,
        { getType: () => 'dateListValue', template: dateListValueTemplate } as PrimeTemplate,
      ]

      setInputSignal(component, 'templates', templates)

      expect(component._listValue()).toBe(listValueTemplate)
      expect(component._translationKeyListValue()).toBe(translationKeyListValueTemplate)
      expect(component._numberListValue()).toBe(numberListValueTemplate)
      expect(component._relativeDateListValue()).toBe(relativeDateListValueTemplate)
      expect(component._stringListValue()).toBe(stringListValueTemplate)
      expect(component._dateListValue()).toBe(dateListValueTemplate)
    })

    it('should handle table filter cell templates with Optimus template prioritization', () => {
      const { component } = createComponent(true)

      const tableFilterCellTemplate = {} as TemplateRef<any>
      const dateTableFilterCellTemplate = {} as TemplateRef<any>
      const relativeDateTableFilterCellTemplate = {} as TemplateRef<any>
      const translationKeyTableFilterCellTemplate = {} as TemplateRef<any>
      const stringTableFilterCellTemplate = {} as TemplateRef<any>
      const numberTableFilterCellTemplate = {} as TemplateRef<any>

      const templates = [
        { getType: () => 'tableFilterCell', template: tableFilterCellTemplate } as PrimeTemplate,
        { getType: () => 'dateTableFilterCell', template: dateTableFilterCellTemplate } as PrimeTemplate,
        {
          getType: () => 'relativeDateTableFilterCell',
          template: relativeDateTableFilterCellTemplate,
        } as PrimeTemplate,
        {
          getType: () => 'translationKeyTableFilterCell',
          template: translationKeyTableFilterCellTemplate,
        } as PrimeTemplate,
        { getType: () => 'stringTableFilterCell', template: stringTableFilterCellTemplate } as PrimeTemplate,
        { getType: () => 'numberTableFilterCell', template: numberTableFilterCellTemplate } as PrimeTemplate,
      ]

      setInputSignal(component, 'templates', templates)

      expect(component._tableFilterCell()).toBe(tableFilterCellTemplate)
      expect(component._dateTableFilterCell()).toBe(dateTableFilterCellTemplate)
      expect(component._relativeDateTableFilterCell()).toBe(relativeDateTableFilterCellTemplate)
      expect(component._translationKeyTableFilterCell()).toBe(translationKeyTableFilterCellTemplate)
      expect(component._stringTableFilterCell()).toBe(stringTableFilterCellTemplate)
      expect(component._numberTableFilterCell()).toBe(numberTableFilterCellTemplate)
    })

    it('should handle subtitle and other miscellaneous templates', () => {
      const { component } = createComponent(true)

      const gridItemSubtitleLinesTemplate = {} as TemplateRef<any>
      const listItemSubtitleLinesTemplate = {} as TemplateRef<any>
      const topCenterTemplate = {} as TemplateRef<any>
      const topStartTemplate = {} as TemplateRef<any>
      const topEndTemplate = {} as TemplateRef<any>

      const templates = [
        { getType: () => 'gridItemSubtitleLines', template: gridItemSubtitleLinesTemplate } as PrimeTemplate,
        { getType: () => 'listItemSubtitleLines', template: listItemSubtitleLinesTemplate } as PrimeTemplate,
        { getType: () => 'topCenter', template: topCenterTemplate } as PrimeTemplate,
        { getType: () => 'topStart', template: topStartTemplate } as PrimeTemplate,
        { getType: () => 'topEnd', template: topEndTemplate } as PrimeTemplate,
      ]

      setInputSignal(component, 'templates', templates)

      expect(component._gridItemSubtitleLines()).toBe(gridItemSubtitleLinesTemplate)
      expect(component._listItemSubtitleLines()).toBe(listItemSubtitleLinesTemplate)
      expect(component._topCenter()).toBe(topCenterTemplate)
      expect(component._topStart()).toBe(topStartTemplate)
      expect(component._topEnd()).toBe(topEndTemplate)
    })

    it('should fall back to child template for all template types when no Optimus template is found', () => {
      const { component } = createComponent(true)

      const mockTemplate = {} as TemplateRef<any>

      setInputSignal(component, 'templates', [])
      setInputSignal(component, 'childTableCell', mockTemplate)
      setInputSignal(component, 'childDateTableCell', mockTemplate)
      setInputSignal(component, 'childRelativeDateTableCell', mockTemplate)
      setInputSignal(component, 'childTranslationKeyTableCell', mockTemplate)
      setInputSignal(component, 'childGridItemSubtitleLines', mockTemplate)
      setInputSignal(component, 'childListItemSubtitleLines', mockTemplate)
      setInputSignal(component, 'childStringTableCell', mockTemplate)
      setInputSignal(component, 'childNumberTableCell', mockTemplate)
      setInputSignal(component, 'childGridItem', mockTemplate)
      setInputSignal(component, 'childListItem', mockTemplate)
      setInputSignal(component, 'childTopCenter', mockTemplate)
      setInputSignal(component, 'childTopStart', mockTemplate)
      setInputSignal(component, 'childTopEnd', mockTemplate)
      setInputSignal(component, 'childListValue', mockTemplate)
      setInputSignal(component, 'childTranslationKeyListValue', mockTemplate)
      setInputSignal(component, 'childNumberListValue', mockTemplate)
      setInputSignal(component, 'childRelativeDateListValue', mockTemplate)
      setInputSignal(component, 'childStringListValue', mockTemplate)
      setInputSignal(component, 'childDateListValue', mockTemplate)
      setInputSignal(component, 'childTableFilterCell', mockTemplate)
      setInputSignal(component, 'childDateTableFilterCell', mockTemplate)
      setInputSignal(component, 'childRelativeDateTableFilterCell', mockTemplate)
      setInputSignal(component, 'childTranslationKeyTableFilterCell', mockTemplate)
      setInputSignal(component, 'childStringTableFilterCell', mockTemplate)
      setInputSignal(component, 'childNumberTableFilterCell', mockTemplate)
      setInputSignal(component, 'childColumnHeader', mockTemplate)

      expect(component._tableCell()).toBe(mockTemplate)
      expect(component._dateTableCell()).toBe(mockTemplate)
      expect(component._relativeDateTableCell()).toBe(mockTemplate)
      expect(component._translationKeyTableCell()).toBe(mockTemplate)
      expect(component._gridItemSubtitleLines()).toBe(mockTemplate)
      expect(component._listItemSubtitleLines()).toBe(mockTemplate)
      expect(component._stringTableCell()).toBe(mockTemplate)
      expect(component._numberTableCell()).toBe(mockTemplate)
      expect(component._gridItem()).toBe(mockTemplate)
      expect(component._listItem()).toBe(mockTemplate)
      expect(component._topCenter()).toBe(mockTemplate)
      expect(component._topStart()).toBe(mockTemplate)
      expect(component._topEnd()).toBe(mockTemplate)
      expect(component._listValue()).toBe(mockTemplate)
      expect(component._translationKeyListValue()).toBe(mockTemplate)
      expect(component._numberListValue()).toBe(mockTemplate)
      expect(component._relativeDateListValue()).toBe(mockTemplate)
      expect(component._stringListValue()).toBe(mockTemplate)
      expect(component._dateListValue()).toBe(mockTemplate)
      expect(component._tableFilterCell()).toBe(mockTemplate)
      expect(component._dateTableFilterCell()).toBe(mockTemplate)
      expect(component._relativeDateTableFilterCell()).toBe(mockTemplate)
      expect(component._translationKeyTableFilterCell()).toBe(mockTemplate)
      expect(component._stringTableFilterCell()).toBe(mockTemplate)
      expect(component._numberTableFilterCell()).toBe(mockTemplate)
      expect(component._columnHeader()).toBe(mockTemplate)
    })

    it('should return undefined for all template types when neither Optimus nor child template is defined', () => {
      const { component } = createComponent(true)

      setInputSignal(component, 'templates', [])
      setInputSignal(component, 'childTableCell', undefined)
      setInputSignal(component, 'childDateTableCell', undefined)
      setInputSignal(component, 'childRelativeDateTableCell', undefined)
      setInputSignal(component, 'childTranslationKeyTableCell', undefined)
      setInputSignal(component, 'childGridItemSubtitleLines', undefined)
      setInputSignal(component, 'childListItemSubtitleLines', undefined)
      setInputSignal(component, 'childStringTableCell', undefined)
      setInputSignal(component, 'childNumberTableCell', undefined)
      setInputSignal(component, 'childGridItem', undefined)
      setInputSignal(component, 'childListItem', undefined)
      setInputSignal(component, 'childTopCenter', undefined)
      setInputSignal(component, 'childTopStart', undefined)
      setInputSignal(component, 'childTopEnd', undefined)
      setInputSignal(component, 'childListValue', undefined)
      setInputSignal(component, 'childTranslationKeyListValue', undefined)
      setInputSignal(component, 'childNumberListValue', undefined)
      setInputSignal(component, 'childRelativeDateListValue', undefined)
      setInputSignal(component, 'childStringListValue', undefined)
      setInputSignal(component, 'childDateListValue', undefined)
      setInputSignal(component, 'childTableFilterCell', undefined)
      setInputSignal(component, 'childDateTableFilterCell', undefined)
      setInputSignal(component, 'childRelativeDateTableFilterCell', undefined)
      setInputSignal(component, 'childTranslationKeyTableFilterCell', undefined)
      setInputSignal(component, 'childStringTableFilterCell', undefined)
      setInputSignal(component, 'childNumberTableFilterCell', undefined)
      setInputSignal(component, 'childColumnHeader', undefined)

      expect(component._tableCell()).toBeUndefined()
      expect(component._dateTableCell()).toBeUndefined()
      expect(component._relativeDateTableCell()).toBeUndefined()
      expect(component._translationKeyTableCell()).toBeUndefined()
      expect(component._gridItemSubtitleLines()).toBeUndefined()
      expect(component._listItemSubtitleLines()).toBeUndefined()
      expect(component._stringTableCell()).toBeUndefined()
      expect(component._numberTableCell()).toBeUndefined()
      expect(component._gridItem()).toBeUndefined()
      expect(component._listItem()).toBeUndefined()
      expect(component._topCenter()).toBeUndefined()
      expect(component._topStart()).toBeUndefined()
      expect(component._topEnd()).toBeUndefined()
      expect(component._listValue()).toBeUndefined()
      expect(component._translationKeyListValue()).toBeUndefined()
      expect(component._numberListValue()).toBeUndefined()
      expect(component._relativeDateListValue()).toBeUndefined()
      expect(component._stringListValue()).toBeUndefined()
      expect(component._dateListValue()).toBeUndefined()
      expect(component._tableFilterCell()).toBeUndefined()
      expect(component._dateTableFilterCell()).toBeUndefined()
      expect(component._relativeDateTableFilterCell()).toBeUndefined()
      expect(component._translationKeyTableFilterCell()).toBeUndefined()
      expect(component._stringTableFilterCell()).toBeUndefined()
      expect(component._numberTableFilterCell()).toBeUndefined()
      expect(component._columnHeader()).toBeUndefined()
    })
  })

  describe('header content projection (topCenter)', () => {
    const createHostFixture = (Host: any) => {
      const slotService = {
        isSomeComponentDefinedForSlot: jest.fn(() => new BehaviorSubject<boolean>(true).asObservable()),
      } as unknown as SlotService

      TestBed.configureTestingModule({
        declarations: [InteractiveDataViewComponent, Host],
        imports: [PrimeTemplate],
        providers: [{ provide: SlotService, useValue: slotService }, DataViewStateService],
      })

      const fixture = TestBed.createComponent(Host)
      fixture.detectChanges()
      return fixture
    }

    const hostWith = (innerTemplate: string) =>
      Component({
        standalone: false,
        template: `<ocx-interactive-data-view>${innerTemplate}</ocx-interactive-data-view>`,
      })(class {})

    describe('topCenter', () => {
      it('should render projected #topCenter content', () => {
        const fixture = createHostFixture(
          hostWith(`<ng-template #topCenter><span data-testid="top-center-custom">TOP_CENTER</span></ng-template>`)
        )

        expect(fixture.nativeElement.textContent).toContain('TOP_CENTER')
      })

      it('should render projected pTemplate="topCenter" content', () => {
        const fixture = createHostFixture(
          hostWith(
            `<ng-template pTemplate="topCenter"><span data-testid="top-center-custom">TOP_CENTER_PRIME</span></ng-template>`
          )
        )

        expect(fixture.nativeElement.textContent).toContain('TOP_CENTER_PRIME')
      })
    })

    describe('default header (no templates provided)', () => {
      it('should render the default left-hand and right-hand controls', () => {
        const fixture = createHostFixture(hostWith(''))

        expect(fixture.nativeElement.querySelector('ocx-data-layout-selection')).not.toBeNull()
        expect(fixture.nativeElement.querySelector('ocx-data-list-grid-sorting')).not.toBeNull()
      })
    })
  })

  describe('effects behavior', () => {
    it('should call service setFilters when filters change via effect', () => {
      const { component } = createComponent(true)

      const filters = [{ columnId: 'c1', filterType: 'stringContains', value: 'test' } as any]

      component.filters = filters

      expect(component.stateService.filters()).toEqual(filters)
    })

    describe('console warning for empty displayed columns', () => {
      let consoleWarnSpy: jest.Mock

      beforeEach(() => {
        consoleWarnSpy = mockLoggerWarn()
      })

      afterEach(() => {
        jest.restoreAllMocks()
      })

      it('should still render list/grid rows when displayed columns is empty', () => {
        const { fixture, component } = createComponentWithFixture(true)

        fixture.componentRef.setInput('columns', [{ id: 'c1', nameKey: 'C1' } as any])
        fixture.componentRef.setInput('data', [{ id: '1', name: 'Item 1' } as any])
        component.ngOnInit()
        fixture.detectChanges()

        // Empty displayed columns
        fixture.componentRef.setInput('displayedColumnKeys', [])
        fixture.detectChanges()

        // Component should still render (no error)
        expect(component.displayedColumns()).toEqual([])
        expect(fixture.nativeElement).toBeTruthy()
      })

      it('should bind sort dropdown to displayed columns', () => {
        const { fixture, component } = createComponentWithFixture(true)

        const c1 = { id: 'c1', nameKey: 'C1', sortable: true } as any
        const c2 = { id: 'c2', nameKey: 'C2', sortable: true } as any

        fixture.componentRef.setInput('columns', [c1, c2])
        fixture.componentRef.setInput('displayedColumnKeys', ['c1', 'c2'])
        component.ngOnInit()
        fixture.detectChanges()

        // When displayed columns has items, sort dropdown should have those columns
        expect(component.displayedColumns()).toEqual([c1, c2])

        // When empty, displayed columns is empty
        fixture.componentRef.setInput('displayedColumnKeys', [])
        fixture.detectChanges()
        expect(component.displayedColumns()).toEqual([])
      })

      it('should warn when column picker clears all displayed columns (post-initial transition via picker)', () => {
        const { fixture, component } = createComponentWithFixture(true)

        const c1 = { id: 'c1', nameKey: 'C1' } as any
        const c2 = { id: 'c2', nameKey: 'C2' } as any

        fixture.componentRef.setInput('columns', [c1, c2])
        fixture.componentRef.setInput('displayedColumnKeys', ['c1', 'c2'])
        fixture.componentRef.setInput('customGroupKey', 'custom')
        component.ngOnInit()
        fixture.detectChanges()

        consoleWarnSpy.mockClear()

        // Simulate column picker clearing all columns via onColumnSelectionChange
        component.onColumnSelectionChange({ activeColumns: [] } as any)
        TestBed.tick()

        expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('Displayed columns is empty'))
      })

      it('should warn when column group selection changes to empty group (post-initial)', () => {
        const { fixture, component } = createComponentWithFixture(true)

        const c1 = { id: 'c1', nameKey: 'g1', predefinedGroupKeys: ['g1'] } as any
        const c2 = { id: 'c2', nameKey: 'g2', predefinedGroupKeys: ['g2'] } as any

        fixture.componentRef.setInput('columns', [c1, c2])
        fixture.componentRef.setInput('defaultGroupKey', 'g1')
        fixture.componentRef.setInput('customGroupKey', 'custom')
        component.ngOnInit()
        fixture.detectChanges()

        consoleWarnSpy.mockClear()

        // Select an empty group (g2 has no columns selected)
        component.onColumnGroupSelectionChange({
          groupKey: 'g2',
          activeColumns: [],
        } as any)
        TestBed.tick()

        expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('Displayed columns is empty'))
      })
    })

    it('should call service setSortColumn and setSortDirection when sortField changes via effect', () => {
      const { component } = createComponent(true)
      component.sortField = 'name'

      expect(component.stateService.sortColumn()).toBe('name')
    })

    it('should call service setSortDirection when sortDirection changes via effect', () => {
      const { component } = createComponent(true)
      component.sortDirection = DataSortDirection.DESCENDING

      expect(component.stateService.sortDirection()).toBe(DataSortDirection.DESCENDING)
    })

    it('should call service setLayout when layout changes via effect', () => {
      const { component } = createComponent(true)
      component.layout = 'grid'

      expect((component as any).stateService.layout()).toBe('grid')
    })

    it('should call service setActivePage when page changes via effect', () => {
      const { component } = createComponent(true)
      component.page = 3

      expect(component.stateService.activePage()).toBe(3)
    })

    it('should call service setPageSize when pageSize changes via effect', () => {
      const { component } = createComponent(true)
      component.pageSize = 50

      expect(component.stateService.pageSize()).toBe(50)
    })

    it('should not call setPageSize when pageSize is undefined', () => {
      const { component } = createComponent(true)
      component.pageSize = 10

      expect(component.stateService.pageSize()).toBe(10)
    })

    it('should clear selectedGroupKey via layout effect when invalid group is selected', () => {
      const { component } = createComponent(true)

      component.columns = [{ id: 'c1', nameKey: 'validGroup', predefinedGroupKeys: [] } as any]
      setInputSignal(component, 'customGroupKey', 'custom')
      component.selectedGroupKey = 'invalidGroup'

      component.stateService.layout.set('grid')
      TestBed.tick()

      expect((component as any).stateService.activeColumnGroupKey()).toBeUndefined()
    })

    it('should not clear selectedGroupKey via layout effect when valid group is selected', () => {
      const { component } = createComponent(true)

      component.columns = [{ id: 'c1', nameKey: 'validGroup', predefinedGroupKeys: ['validGroup'] } as any]
      setInputSignal(component, 'customGroupKey', 'custom')
      component.selectedGroupKey = 'validGroup'

      component.stateService.layout.set('table')
      TestBed.tick()

      expect((component as any).stateService.activeColumnGroupKey()).toBe('validGroup')
    })

    it('should not clear selectedGroupKey when it equals customGroupKey', () => {
      const { component } = createComponent(true)

      setInputSignal(component, 'columns', [{ id: 'c1', nameKey: 'group1', predefinedGroupKeys: [] } as any])
      setInputSignal(component, 'customGroupKey', 'myCustom')
      component.selectedGroupKey = 'myCustom'

      component.stateService.layout.set('list')
      TestBed.tick()

      expect((component as any).stateService.activeColumnGroupKey()).toBe('myCustom')
    })
  })

  describe('registerEventListenerForDataView', () => {
    it('should not register listeners when outputs are not observed', () => {
      const { component } = createComponent(true)

      // Given: No subscriptions to parent InteractiveDataViewComponent outputs
      // (component.deleteItem, viewItem, etc. are not observed)

      // Given: Mock child DataViewComponent
      const mockDataView = {
        deleteItem: { observed: () => false, subscribe: jest.fn() },
        viewItem: { observed: () => false, subscribe: jest.fn() },
        editItem: { observed: () => false, subscribe: jest.fn() },
        selectionChanged: { observed: () => false, subscribe: jest.fn() },
      }

      setInputSignal(component, 'dataViewComponent', mockDataView)

      // When: Registering event listeners
      component.registerEventListenerForDataView()

      // Then: Since parent outputs are not observed, don't subscribe to child
      expect(mockDataView.deleteItem.subscribe).not.toHaveBeenCalled()
      expect(mockDataView.viewItem.subscribe).not.toHaveBeenCalled()
      expect(mockDataView.editItem.subscribe).not.toHaveBeenCalled()
      expect(mockDataView.selectionChanged.subscribe).not.toHaveBeenCalled()
    })

    it('should register deleteItem listener when observed and not already registered', () => {
      const { component } = createComponent(true)

      // Given: Subscribe to parent InteractiveDataViewComponent's deleteItem output
      // This simulates an external consumer listening to the parent component's events
      component.deleteItem.subscribe(jest.fn())

      // Given: Mock child DataViewComponent where deleteItem is NOT yet observed
      // observed() returns false = no one has subscribed to the child's output yet
      // This means we need to create a subscription to forward events from child to parent
      const mockDataView = {
        deleteItem: { observed: () => false, subscribe: jest.fn() },
        viewItem: { observed: () => false, subscribe: jest.fn() },
        editItem: { observed: () => false, subscribe: jest.fn() },
        selectionChanged: { observed: () => false, subscribe: jest.fn() },
      }

      setInputSignal(component, 'dataViewComponent', mockDataView)

      // When: Registering event listeners
      component.registerEventListenerForDataView()

      // Then: Since parent's deleteItem is observed but child's is not,
      // the method should subscribe to child's deleteItem to establish event forwarding
      expect(mockDataView.deleteItem.subscribe).toHaveBeenCalled()
    })

    it('should not register listeners twice when already observed in dataView', () => {
      const { component } = createComponent(true)

      // Given: Subscribe to parent InteractiveDataViewComponent's outputs
      component.deleteItem.subscribe(jest.fn())
      component.viewItem.subscribe(jest.fn())

      // Given: Mock child DataViewComponent where outputs are ALREADY observed
      // observed() returns true = someone already subscribed (previous call established forwarding)
      const mockDataView = {
        deleteItem: { observed: () => true, subscribe: jest.fn() },
        viewItem: { observed: () => true, subscribe: jest.fn() },
        editItem: { observed: () => false, subscribe: jest.fn() },
        selectionChanged: { observed: () => false, subscribe: jest.fn() },
      }

      setInputSignal(component, 'dataViewComponent', mockDataView)

      // When: Registering event listeners
      component.registerEventListenerForDataView()

      // Then: Child's outputs are already observed, so don't subscribe again
      expect(mockDataView.deleteItem.subscribe).not.toHaveBeenCalled()
      expect(mockDataView.viewItem.subscribe).not.toHaveBeenCalled()
    })

    it('should register viewItem listener when observed and not already registered', () => {
      const { component } = createComponent(true)

      component.viewItem.subscribe(jest.fn())

      const mockDataView = {
        deleteItem: { observed: () => false, subscribe: jest.fn() },
        viewItem: { observed: () => false, subscribe: jest.fn() },
        editItem: { observed: () => false, subscribe: jest.fn() },
        selectionChanged: { observed: () => false, subscribe: jest.fn() },
      }

      setInputSignal(component, 'dataViewComponent', mockDataView)

      component.registerEventListenerForDataView()

      expect(mockDataView.viewItem.subscribe).toHaveBeenCalled()
      expect(mockDataView.deleteItem.subscribe).not.toHaveBeenCalled()
    })

    it('should register editItem listener when observed and not already registered', () => {
      const { component } = createComponent(true)

      component.editItem.subscribe(jest.fn())

      const mockDataView = {
        deleteItem: { observed: () => false, subscribe: jest.fn() },
        viewItem: { observed: () => false, subscribe: jest.fn() },
        editItem: { observed: () => false, subscribe: jest.fn() },
        selectionChanged: { observed: () => false, subscribe: jest.fn() },
      }

      setInputSignal(component, 'dataViewComponent', mockDataView)

      component.registerEventListenerForDataView()

      expect(mockDataView.editItem.subscribe).toHaveBeenCalled()
    })

    it('should register selectionChanged listener when observed and not already registered', () => {
      const { component } = createComponent(true)

      component.selectionChanged.subscribe(jest.fn())

      const mockDataView = {
        deleteItem: { observed: () => false, subscribe: jest.fn() },
        viewItem: { observed: () => false, subscribe: jest.fn() },
        editItem: { observed: () => false, subscribe: jest.fn() },
        selectionChanged: { observed: () => false, subscribe: jest.fn() },
      }

      setInputSignal(component, 'dataViewComponent', mockDataView)

      component.registerEventListenerForDataView()

      expect(mockDataView.selectionChanged.subscribe).toHaveBeenCalled()
    })

    it('should handle undefined dataViewComponent gracefully when outputs are observed', () => {
      const { component } = createComponent(true)

      component.deleteItem.subscribe(jest.fn())
      component.viewItem.subscribe(jest.fn())
      component.editItem.subscribe(jest.fn())
      component.selectionChanged.subscribe(jest.fn())

      setInputSignal(component, 'dataViewComponent', undefined)

      expect(() => component.registerEventListenerForDataView()).not.toThrow()
    })
  })

  describe('edge cases and integration', () => {
    it('should handle rapid layout changes without breaking state', () => {
      const { component } = createComponent(true)

      setInputSignal(component, 'columns', [{ id: 'c1', nameKey: 'group1', predefinedGroupKeys: [] } as any])
      setInputSignal(component, 'customGroupKey', 'custom')

      component.stateService.layout.set('grid')
      TestBed.tick()
      component.stateService.layout.set('list')
      TestBed.tick()
      component.stateService.layout.set('table')
      TestBed.tick()

      expect((component as any).stateService.layout()).toBe('table')
    })

    it('should handle empty columns array gracefully', () => {
      const { component } = createComponent(true)

      component.columns = []
      component.displayedColumnKeys.set(['c1', 'c2'])

      expect(component.displayedColumns()).toEqual([])
    })

    it('should properly filter displayedColumns when some keys do not match', () => {
      const { component } = createComponent(true)

      const c1 = { id: 'c1', nameKey: 'C1' } as any
      const c2 = { id: 'c2', nameKey: 'C2' } as any
      component.columns = [c1, c2]

      component.displayedColumnKeys.set(['c1', 'nonexistent', 'c2', 'another-missing'])

      expect(component.displayedColumns()).toEqual([c1, c2])
    })

    it('should maintain correct order of displayedColumns based on displayedColumnKeys', () => {
      const { component } = createComponent(true)

      const c1 = { id: 'c1', nameKey: 'C1' } as any
      const c2 = { id: 'c2', nameKey: 'C2' } as any
      const c3 = { id: 'c3', nameKey: 'C3' } as any
      component.columns = [c1, c2, c3]

      component.displayedColumnKeys.set(['c3', 'c1', 'c2'])

      expect(component.displayedColumns()).toEqual([c3, c1, c2])
    })
  })

  describe('state synchronization', () => {
    it('should synchronize state when multiple inputs change in ngOnInit', () => {
      const { fixture, component } = createComponentWithFixture(true)

      fixture.componentRef.setInput('columns', [
        { id: 'c1', nameKey: 'g1', predefinedGroupKeys: ['g1'] } as any,
        { id: 'c2', nameKey: 'G2', predefinedGroupKeys: ['g2'] } as any,
      ])
      fixture.componentRef.setInput('defaultGroupKey', 'g1')
      fixture.componentRef.setInput('customGroupKey', 'custom')
      fixture.componentRef.setInput('layout', 'grid')

      component.ngOnInit()
      TestBed.tick()

      expect((component as any).stateService.activeColumnGroupKey()).toBe('g1')
      expect(component.displayedColumnKeys()).toEqual(['c1'])
    })

    it('should sync all component states to service signals through handlers', () => {
      const { component } = createComponent(true)

      component.onDataViewLayoutChange('table')
      component.sorting({ sortField: 'name', sortColumn: 'name', sortDirection: 'ASCENDING' } as any)
      component.filtering([{ columnId: 'c1', value: 'x' } as any])
      component.onPageChange(1)
      component.onPageSizeChange(25)
      TestBed.tick()

      // Verify that service has the updated state
      expect(component.stateService.layout()).toBe('table')
      expect(component.stateService.activePage()).toBe(1)
      expect(component.stateService.pageSize()).toBe(25)
      expect(component.stateService.sortColumn()).toBe('name')
      expect(component.stateService.sortDirection()).toBe('ASCENDING' as any)
      expect(component.stateService.filters()).toEqual([{ columnId: 'c1', value: 'x' }])
    })
  })

  describe('public handlers', () => {
    it('should update action column config in service onActionColumnConfigChange', () => {
      const { component } = createComponent(true)

      const event = {
        frozenActionColumn: true,
        actionColumnPosition: 'left',
      } as any

      component.onActionColumnConfigChange(event)

      expect(component.stateService.actionColumnConfigFrozen()).toBe(true)
      expect(component.stateService.actionColumnConfigPosition()).toBe('left')
    })
  })

  describe('empty displayed columns warning', () => {
    const makeColumn = (id: string) => ({ id, nameKey: id }) as any

    it('should not warn on initial empty displayed columns resolution', () => {
      const consoleWarnSpy = mockLoggerWarn()
      const { component } = createComponent(true)

      // Set up columns but don't set any displayedColumnKeys - initial resolution
      component.columns = [makeColumn('c1'), makeColumn('c2')]
      component.ngOnInit()
      TestBed.tick()

      // No warning on initial resolution even if displayedColumns is empty
      expect(consoleWarnSpy).not.toHaveBeenCalled()
      jest.restoreAllMocks()
    })

    it('should warn when displayed columns transition to empty after initial resolution via displayedColumnKeys', () => {
      const consoleWarnSpy = mockLoggerWarn()
      const { fixture, component } = createComponentWithFixture(true)

      fixture.componentRef.setInput('columns', [makeColumn('c1'), makeColumn('c2')])
      fixture.componentRef.setInput('displayedColumnKeys', ['c1'])
      component.ngOnInit()
      fixture.detectChanges()
      TestBed.tick()

      consoleWarnSpy.mockClear()

      // Now transition to empty
      fixture.componentRef.setInput('displayedColumnKeys', [])
      fixture.detectChanges()
      TestBed.tick()

      expect(consoleWarnSpy).toHaveBeenCalledTimes(1)
      expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('Displayed columns is empty'))
      jest.restoreAllMocks()
    })

    it('should warn on each subsequent transition to empty displayed columns', () => {
      const consoleWarnSpy = mockLoggerWarn()
      const { fixture, component } = createComponentWithFixture(true)

      fixture.componentRef.setInput('columns', [makeColumn('c1'), makeColumn('c2')])
      fixture.componentRef.setInput('displayedColumnKeys', ['c1'])
      component.ngOnInit()
      fixture.detectChanges()
      TestBed.tick()

      consoleWarnSpy.mockClear()

      // First transition to empty
      fixture.componentRef.setInput('displayedColumnKeys', [])
      fixture.detectChanges()
      TestBed.tick()
      expect(consoleWarnSpy).toHaveBeenCalledTimes(1)

      // Back to non-empty
      fixture.componentRef.setInput('displayedColumnKeys', ['c1'])
      fixture.detectChanges()
      TestBed.tick()

      // Second transition to empty
      fixture.componentRef.setInput('displayedColumnKeys', [])
      fixture.detectChanges()
      TestBed.tick()
      expect(consoleWarnSpy).toHaveBeenCalledTimes(2)

      jest.restoreAllMocks()
    })

    it('should warn when displayedColumnKeys is set to empty array from outside after init', () => {
      const consoleWarnSpy = mockLoggerWarn()
      const { fixture, component } = createComponentWithFixture(true)

      fixture.componentRef.setInput('columns', [makeColumn('c1'), makeColumn('c2')])
      fixture.componentRef.setInput('displayedColumnKeys', ['c1', 'c2'])
      component.ngOnInit()
      fixture.detectChanges()
      TestBed.tick()

      consoleWarnSpy.mockClear()

      // External input sets displayedColumnKeys to empty
      fixture.componentRef.setInput('displayedColumnKeys', [])
      fixture.detectChanges()
      TestBed.tick()

      expect(consoleWarnSpy).toHaveBeenCalledTimes(1)
      expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('Displayed columns is empty'))
      jest.restoreAllMocks()
    })

    it('should not warn when initial displayedColumnKeys is set to empty via input', () => {
      const consoleWarnSpy = mockLoggerWarn()
      const { fixture, component } = createComponentWithFixture(true)

      // Set empty displayedColumnKeys from the start
      fixture.componentRef.setInput('columns', [makeColumn('c1'), makeColumn('c2')])
      fixture.componentRef.setInput('displayedColumnKeys', [])
      component.ngOnInit()
      fixture.detectChanges()
      TestBed.tick()

      // No warning on initial resolution
      expect(consoleWarnSpy).not.toHaveBeenCalled()
      jest.restoreAllMocks()
    })
  })

  describe('row grouping pass-through', () => {
    it('should resolve the group cell template from the content child when no input is set', () => {
      const childTpl = {} as any

      const { component: withChild } = createComponent()
      setInputSignal(withChild, 'groupCellTemplate', undefined)
      setInputSignal(withChild, 'optimusGroupCell', undefined)
      setInputSignal(withChild, 'childGroupCell', childTpl)
      expect((withChild as any)._groupCell()).toBe(childTpl)
    })

    it('should default rowGrouping to undefined', () => {
      const { component } = createComponent()
      expect(component.rowGrouping()).toBeUndefined()
    })
  })
})

describe('InteractiveDataViewComponent (rendering)', () => {
  it('should forward tableAriaLabel through ocx-data-view to the rendered table', async () => {
    const slotService: Pick<SlotService, 'isSomeComponentDefinedForSlot'> = {
      isSomeComponentDefinedForSlot: () => new BehaviorSubject<boolean>(false).asObservable(),
    }
    await TestBed.configureTestingModule({
      imports: [AngularAcceleratorModule],
      providers: [
        provideTranslateTestingService({ en: {} }),
        provideUserServiceMock(),
        provideAppStateServiceMock(),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: SlotService, useValue: slotService },
      ],
    }).compileComponents()

    const fixture = TestBed.createComponent(InteractiveDataViewComponent)
    fixture.componentRef.setInput('columns', [{ id: 'name', nameKey: 'NAME', columnType: ColumnType.STRING }])
    fixture.componentRef.setInput('data', [{ id: '1', name: 'Alice' }])
    fixture.componentRef.setInput('tableAriaLabel', 'Orders overview')
    fixture.componentInstance.layout = 'table'
    fixture.detectChanges()
    await fixture.whenStable()
    fixture.detectChanges()

    const table = (fixture.nativeElement as HTMLElement).querySelector('table')
    expect(table?.getAttribute('aria-label')).toBe('Orders overview')
  })
})

describe('InteractiveDataViewComponent [a11y] two instances on one page', () => {
  const columns = [
    {
      id: 'name',
      nameKey: 'NAME',
      columnType: ColumnType.STRING,
      sortable: true,
      filterable: true,
      predefinedGroupKeys: ['PREDEFINED_GROUP'],
    },
    {
      id: 'city',
      nameKey: 'CITY',
      columnType: ColumnType.STRING,
      sortable: true,
      predefinedGroupKeys: ['PREDEFINED_GROUP'],
    },
  ]
  const data = [
    { id: '1', name: 'Alice', city: 'Berlin' },
    { id: '2', name: 'Bob', city: 'Paris' },
  ]

  const createInstances = async (layout: 'table' | 'list') => {
    const slotService: Pick<SlotService, 'isSomeComponentDefinedForSlot'> = {
      isSomeComponentDefinedForSlot: () => new BehaviorSubject<boolean>(false).asObservable(),
    }
    await TestBed.configureTestingModule({
      imports: [AngularAcceleratorModule],
      providers: [
        provideTranslateTestingService({ en: {} }),
        provideUserServiceMock(),
        provideAppStateServiceMock(),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: SlotService, useValue: slotService },
      ],
    }).compileComponents()
    TestBed.inject(UserServiceMock).permissionsTopic$.publish(['VIEW'])

    const fixtures = [
      TestBed.createComponent(InteractiveDataViewComponent),
      TestBed.createComponent(InteractiveDataViewComponent),
    ]
    for (const fixture of fixtures) {
      fixture.componentRef.setInput('columns', columns)
      fixture.componentRef.setInput('data', data)
      fixture.componentRef.setInput('disableFilterView', false)
      fixture.componentRef.setInput('viewPermission', 'VIEW')
      fixture.componentRef.setInput('filterViewDisplayMode', 'chips')
      fixture.componentInstance.filters = [{ columnId: 'name', value: 'Alice' }]
      fixture.componentInstance.layout = layout
      fixture.componentInstance.viewItem.subscribe(() => undefined)
      fixture.componentInstance.editItem.subscribe(() => undefined)
      fixture.componentInstance.deleteItem.subscribe(() => undefined)
      fixture.detectChanges()
      await fixture.whenStable()
      fixture.detectChanges()
      await fixture.whenStable()
      fixture.detectChanges()
    }
    return fixtures
  }

  const roots = (fixtures: { nativeElement: Element }[]) => fixtures.map((fixture) => fixture.nativeElement)

  it('should keep ids unique and id associations within each instance in table layout', async () => {
    const [first, second] = await createInstances('table')
    for (const fixture of [first, second]) {
      fixture.debugElement.query(By.directive(CustomGroupColumnSelectorComponent)).componentInstance.visible.set(true)
      fixture.detectChanges()
    }

    const secondEl: HTMLElement = second.nativeElement
    expect(first.nativeElement.querySelector('#interactiveDataViewHeader')).not.toBeNull()
    expect(secondEl.querySelector('#interactiveDataViewHeader-1')).not.toBeNull()
    expect(secondEl.querySelector('#interactiveDataViewContent-1')).not.toBeNull()
    expect(secondEl.querySelector('label[for="columnGroupSelectionDropdown-1"]')).not.toBeNull()
    expect(secondEl.querySelector('#columnGroupSelectionDropdown-1')).not.toBeNull()
    expect(secondEl.querySelector('#frozenActionColumn-1')?.getAttribute('aria-labelledby')).toBe(
      'frozenActionColumnLabel-1'
    )
    expect(secondEl.querySelector('#frozenActionColumnLabel-1')).not.toBeNull()
    expect(secondEl.querySelector('#actionColumnPositionLabel-1')).not.toBeNull()
    expect(secondEl.querySelector('#customGroupColumnSelectorButton-1 button')?.getAttribute('aria-controls')).toBe(
      'customGroupColumnSelectorDialog-1'
    )
    expect(secondEl.querySelector('#customGroupColumnSelectorDialog-1')).not.toBeNull()
    expect(secondEl.querySelector('#ocxFilterViewReset-1')).not.toBeNull()
    expect(secondEl.querySelector('[id="1-viewButton-1"]')).not.toBeNull()
    expect(secondEl.querySelector('#dataTable_Data-1')).not.toBeNull()

    // The chip remove button names itself with the ids of this instance's filter view, never with another one's.
    const filterViewOf = (fixture: ComponentFixture<InteractiveDataViewComponent>): FilterViewComponent =>
      fixture.debugElement.query(By.directive(FilterViewComponent)).componentInstance
    const labelledby = secondEl.querySelector('.ocx-filter-view-chip-remove')?.getAttribute('aria-labelledby')
    expect(labelledby).toContain(filterViewOf(second).chipRemoveLabelId)
    expect(labelledby).toContain(filterViewOf(second).chipTextId(0))
    expect(labelledby).not.toContain(filterViewOf(first).chipRemoveLabelId)

    expectInstanceScopedIds(roots([first, second]))
    await expectNoAxeViolations(document.body, { rules: [...INSTANCE_ID_AXE_RULES] })

    const harness = await TestbedHarnessEnvironment.harnessForFixture(second, InteractiveDataViewHarness)
    expect(await harness.getHeaderStyleClasses()).toBeTruthy()
    expect(await (await harness.getCustomGroupColumnSelector())?.getCancelButton()).toBeTruthy()
    const columnGroupSelect = await harness.getColumnGroupSelectionSelect()
    expect(await columnGroupSelect?.getId()).toBe('columnGroupSelectionDropdownElement-1')
    const filterView = await TestbedHarnessEnvironment.harnessForFixture(second, FilterViewHarness)
    expect(await filterView.getChipsResetFiltersButton()).toBeTruthy()
    expect(await filterView.isAddFilterChipDisabled()).toBe(false)
  })

  it('should keep ids unique and id associations within each instance in list layout', async () => {
    const [first, second] = await createInstances('list')
    for (const fixture of [first, second]) {
      fixture.debugElement.query(By.directive(FilterViewComponent)).componentInstance.panelOpen.set(true)
      fixture.detectChanges()
    }

    const secondEl: HTMLElement = second.nativeElement
    expect(first.nativeElement.querySelector('#dataListGridSortingDropdownInput')).not.toBeNull()
    expect(secondEl.querySelector('label[for="dataListGridSortingDropdownInput-1"]')).not.toBeNull()
    expect(secondEl.querySelector('#dataListGridSortingDropdownInput-1')).not.toBeNull()
    expect(secondEl.querySelector('#dataListGridSortingButton-1')).not.toBeNull()
    expect(secondEl.querySelector('[id="1-viewButton-1"]')).not.toBeNull()

    expectInstanceScopedIds(roots([first, second]))
    await expectNoAxeViolations(document.body, { rules: [...INSTANCE_ID_AXE_RULES] })

    const harness = await TestbedHarnessEnvironment.harnessForFixture(second, InteractiveDataViewHarness)
    expect(await harness.getDataListGridSortingButton()).toBeTruthy()
    expect(await (await harness.getDataListGridSortingSelect())?.getId()).toBe('dataListGridSortingDropdown-1')
  })
})
