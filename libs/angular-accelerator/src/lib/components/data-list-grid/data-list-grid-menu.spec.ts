import { ComponentFixture, TestBed } from '@angular/core/testing'
import { NoopAnimationsModule } from '@angular/platform-browser/animations'
import {
  UserServiceMock,
  provideAppStateServiceMock,
  provideUserServiceMock,
} from '@onecx/angular-integration-interface/mocks'
import {
  ensureIntersectionObserverMockExists,
  ensureOriginMockExists,
  provideTranslateTestingService,
} from '@onecx/angular-testing'
import { MenuItem, OpenngIcons } from '@openng/optimus-ui/api'
import { firstValueFrom } from 'rxjs'
import { AngularAcceleratorModule } from '../../angular-accelerator.module'
import { AngularAcceleratorOptimusModule } from '../../angular-accelerator-optimus.module'
import { DataAction } from '../../model/data-action'
import { DataListGridComponent } from './data-list-grid.component'

ensureOriginMockExists()
ensureIntersectionObserverMockExists()

const MARKER = { id: 'menu-marker', label: 'menu marker item' }
const PERMISSIONS = ['VIEW', 'EDIT', 'DELETE']
const OBSERVED_ACTIONS = ['viewItem', 'editItem', 'deleteItem'] as const
/** The automation ids a menu item carries, with and without the hidden variant. */
const ARRAY_IDS = ['data-grid-action-button', 'data-grid-action-button-hidden', 'data-grid-action-button']
const CUSTOM_ACTION: DataAction = {
  permission: 'CUSTOM#ACTION',
  labelKey: 'CUSTOM_ACTION',
  icon: 'pi pi-cog',
  classes: ['a', 'b'],
  actionEnabledField: 'ready',
  actionVisibleField: 'label',
}
const LINK_ACTION: DataAction = { permission: 'LINK#ACTION', labelKey: 'LINK_ACTION', routerLink: '/target' }
const TRANSLATIONS = {
  en: {
    OCX_DATA_LIST_GRID: { MENU: { VIEW: 'View', EDIT: 'Edit', DELETE: 'Delete', DEFAULT: 'Default Action' } },
    CUSTOM_VIEW: 'Custom View',
    CUSTOM_ACTION: 'Custom Action',
    LINK_ACTION: 'Link Action',
  },
}

/** A single menu input name; the union keeps the `setInput` calls type checked. */
type MenuInputName =
  | 'viewPermission'
  | 'editPermission'
  | 'deletePermission'
  | 'viewMenuItemKey'
  | 'editMenuItemKey'
  | 'deleteMenuItemKey'
  | 'viewActionEnabledField'
  | 'editActionEnabledField'
  | 'deleteActionEnabledField'
  | 'viewActionVisibleField'
  | 'editActionVisibleField'
  | 'deleteActionVisibleField'
  | 'additionalActions'
type MenuInputs = Partial<Record<MenuInputName, unknown>>
interface GridFixture {
  fixture: ComponentFixture<DataListGridComponent>
  component: DataListGridComponent
  userServiceMock: UserServiceMock
}

async function configureGridModule(): Promise<void> {
  await TestBed.configureTestingModule({
    imports: [AngularAcceleratorOptimusModule, AngularAcceleratorModule, NoopAnimationsModule],
    providers: [provideTranslateTestingService(TRANSLATIONS), provideUserServiceMock(), provideAppStateServiceMock()],
  }).compileComponents()
}

async function createGridFixture(subscribeTo: readonly string[] = OBSERVED_ACTIONS): Promise<GridFixture> {
  await configureGridModule()
  const fixture = TestBed.createComponent(DataListGridComponent)
  fixture.componentRef.setInput('data', [MARKER])
  fixture.componentRef.setInput('columns', [{ id: 'label', nameKey: 'LABEL' }])
  fixture.detectChanges()

  const userServiceMock = TestBed.inject(UserServiceMock)
  userServiceMock.permissionsTopic$.publish(PERMISSIONS)
  for (const action of subscribeTo) {
    ;(fixture.componentInstance[action] as { subscribe: (fn: () => void) => void }).subscribe(() => undefined)
  }
  return { fixture, component: fixture.componentInstance, userServiceMock }
}

function setMenuInputs(fixture: ComponentFixture<DataListGridComponent>, inputs: MenuInputs): void {
  for (const [name, value] of Object.entries(inputs)) {
    fixture.componentRef.setInput(name as MenuInputName, value)
  }
}

async function readMenuItems(component: DataListGridComponent): Promise<MenuItem[]> {
  return firstValueFrom(component.gridMenuItems$)
}

describe('DataListGridComponent grid action menu mapping', () => {
  describe('built-in actions', () => {
    it('given all outputs observed and permissions granted, when reading menu items, then view/edit/delete map in order with default labels, icons and ids', async () => {
      const { fixture, component } = await createGridFixture()
      component.setSelectedItem(MARKER as never)
      fixture.detectChanges()

      const items = await readMenuItems(component)

      expect(items.map((item) => item.label)).toEqual(['View', 'Edit', 'Delete'])
      expect(items.map((item) => item.icon)).toEqual([OpenngIcons.EYE, OpenngIcons.PENCIL, OpenngIcons.TRASH])
      expect(items.map((item) => item.automationId)).toEqual(Array(3).fill('data-grid-action-button'))
      items.forEach((item) => {
        expect(item.disabled).toBe(false)
        expect(item.visible).toBe(true)
      })
    })

    it('given custom menu item keys set, when reading menu items, then labels come from the translated custom keys', async () => {
      const { fixture, component } = await createGridFixture()
      setMenuInputs(fixture, {
        viewMenuItemKey: 'CUSTOM_VIEW',
        editMenuItemKey: 'OCX_DATA_LIST_GRID.MENU.EDIT',
        deleteMenuItemKey: 'OCX_DATA_LIST_GRID.MENU.DELETE',
      })
      fixture.detectChanges()

      const items = await readMenuItems(component)

      expect(items.map((item) => item.label)).toEqual(['Custom View', 'Edit', 'Delete'])
    })

    it('given selected item, when invoking a built-in command, then the selected item is emitted through the matching output', async () => {
      const { fixture, component } = await createGridFixture(['viewItem'])
      component.setSelectedItem(MARKER as never)
      fixture.detectChanges()

      const viewSpy = jest.spyOn(component.viewItem, 'emit')
      const items = await readMenuItems(component)
      items[0].command?.({} as never)

      expect(viewSpy).toHaveBeenCalledWith(MARKER)
    })
  })
})

describe('DataListGridComponent menu item state', () => {
  it('given no item selected, when reading menu items, then built-ins are enabled and visible', async () => {
    const { fixture, component } = await createGridFixture()
    setMenuInputs(fixture, {
      viewActionEnabledField: 'ready',
      viewActionVisibleField: 'ready',
      editActionVisibleField: 'ready',
      deleteActionEnabledField: 'ready',
    })
    fixture.detectChanges()

    const items = await readMenuItems(component)

    expect(items).toHaveLength(3)
    items.forEach((item) => {
      expect(item.disabled).toBe(false)
      expect(item.visible).toBe(true)
    })
  })

  it('given enabled fields resolving falsy on the selected item, when reading menu items, then matching items are disabled', async () => {
    const { fixture, component } = await createGridFixture()
    setMenuInputs(fixture, {
      viewActionEnabledField: 'ready',
      editActionEnabledField: 'missingEnabledField',
      deleteActionEnabledField: 'label',
    })
    component.setSelectedItem(MARKER as never)
    fixture.detectChanges()

    const items = await readMenuItems(component)

    expect(items.map((item) => item.disabled)).toEqual([true, true, false])
  })

  it('given a visible field resolving falsy on the selected item, when reading menu items, then only that item is hidden with hidden automation id', async () => {
    const { fixture, component } = await createGridFixture()
    setMenuInputs(fixture, { editActionVisibleField: 'missingVisibleField' })
    component.setSelectedItem(MARKER as never)
    fixture.detectChanges()

    const items = await readMenuItems(component)

    expect(items.map((item) => item.visible)).toEqual([true, false, true])
    expect(items.map((item) => item.automationId)).toEqual(ARRAY_IDS)
  })
})

describe('DataListGridComponent menu gating and additional actions', () => {
  it('given a required permission missing for one action, when reading menu items, then only that built-in is omitted', async () => {
    const { fixture, component, userServiceMock } = await createGridFixture()
    setMenuInputs(fixture, { deletePermission: 'DELETE' })
    userServiceMock.permissionsTopic$.publish(['VIEW', 'EDIT'])
    fixture.detectChanges()

    const items = await readMenuItems(component)

    expect(items.map((item) => item.label)).toEqual(['View', 'Edit'])
  })

  it('given the edit output not observed, when reading menu items, then the edit item is omitted', async () => {
    const { component } = await createGridFixture(['viewItem', 'deleteItem'])

    const items = await readMenuItems(component)

    expect(items.map((item) => item.label)).toEqual(['View', 'Delete'])
  })

  it('given additional actions, when reading menu items, then they are mapped after the built-ins', async () => {
    const { fixture, component, userServiceMock } = await createGridFixture()
    userServiceMock.permissionsTopic$.publish([...PERMISSIONS, 'CUSTOM#ACTION'])
    setMenuInputs(fixture, { additionalActions: [CUSTOM_ACTION] })
    component.setSelectedItem(MARKER as never)
    fixture.detectChanges()

    const items = await readMenuItems(component)
    const action = items[3]

    expect(items.map((item) => item.label)).toEqual(['View', 'Edit', 'Delete', 'Custom Action'])
    expect(action.icon).toBe('pi pi-cog')
    expect(action.styleClass).toBe('a b')
    expect(action.disabled).toBe(true)
    expect(action.visible).toBe(true)
    expect(action.automationId).toBe('data-grid-action-button')
    expect(typeof action.command).toBe('function')
    expect(action.routerLink).toBeUndefined()
  })

  it('given an additional action with a string router link, when reading menu items, then routerLink is set and command undefined', async () => {
    const { fixture, component, userServiceMock } = await createGridFixture()
    userServiceMock.permissionsTopic$.publish([...PERMISSIONS, 'LINK#ACTION'])
    setMenuInputs(fixture, { additionalActions: [LINK_ACTION] })
    fixture.detectChanges()

    const items = await readMenuItems(component)
    const action = items[3]

    expect(action.label).toBe('Link Action')
    expect(action.routerLink).toBe('/target')
    expect(action.command).toBeUndefined()
    expect(action.styleClass).toBe('')
    expect(action.disabled).toBe(false)
    expect(action.visible).toBe(true)
  })

  it('given an additional action without a label key, when reading menu items, then the default action label is used', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined)
    try {
      const { fixture, component, userServiceMock } = await createGridFixture()
      userServiceMock.permissionsTopic$.publish([...PERMISSIONS, 'NO#LABEL'])
      setMenuInputs(fixture, { additionalActions: [{ permission: 'NO#LABEL', routerLink: '/target' }] })
      fixture.detectChanges()

      const items = await readMenuItems(component)

      expect(items[3].label).toBe('Default Action')
    } finally {
      warnSpy.mockRestore()
    }
  })

  it('given an additional action with disabled set, when reading menu items, then the item is disabled even without an enabled field', async () => {
    const { fixture, component, userServiceMock } = await createGridFixture()
    userServiceMock.permissionsTopic$.publish([...PERMISSIONS, 'DISABLED#ACTION'])
    setMenuInputs(fixture, {
      additionalActions: [
        { permission: 'DISABLED#ACTION', labelKey: 'LINK_ACTION', routerLink: '/target', disabled: true },
      ],
    })
    component.setSelectedItem(MARKER as never)
    fixture.detectChanges()

    const items = await readMenuItems(component)

    expect(items[3].disabled).toBe(true)
  })
})
