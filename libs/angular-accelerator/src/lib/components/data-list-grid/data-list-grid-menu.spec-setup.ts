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
import { MenuItem } from '@openng/optimus-ui/api'
import { firstValueFrom } from 'rxjs'
import { AngularAcceleratorModule } from '../../angular-accelerator.module'
import { AngularAcceleratorOptimusModule } from '../../angular-accelerator-optimus.module'
import { DataAction } from '../../model/data-action'
import { DataListGridComponent, ListGridData } from './data-list-grid.component'

ensureOriginMockExists()
ensureIntersectionObserverMockExists()

export const MARKER: ListGridData = { id: 'menu-marker', label: 'menu marker item' }
export const PERMISSIONS = ['VIEW', 'EDIT', 'DELETE']
const OBSERVED_ACTIONS = ['viewItem', 'editItem', 'deleteItem'] as const
/** The automation ids a menu item carries, with and without the hidden variant. */
export const ARRAY_IDS = ['data-grid-action-button', 'data-grid-action-button-hidden', 'data-grid-action-button']
export const ARRAY_IDS_VISIBLE = ['data-grid-action-button', 'data-grid-action-button', 'data-grid-action-button']
export const CUSTOM_ACTION: DataAction = {
  permission: 'CUSTOM#ACTION',
  labelKey: 'CUSTOM_ACTION',
  icon: 'pi pi-cog',
  classes: ['a', 'b'],
  actionEnabledField: 'ready',
  actionVisibleField: 'label',
}
export const LINK_ACTION: DataAction = { permission: 'LINK#ACTION', labelKey: 'LINK_ACTION', routerLink: '/target' }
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

export async function createGridFixture(
  subscribeTo: readonly (typeof OBSERVED_ACTIONS)[number][] = OBSERVED_ACTIONS
): Promise<GridFixture> {
  await configureGridModule()
  const fixture = TestBed.createComponent(DataListGridComponent)
  fixture.componentRef.setInput('data', [MARKER])
  fixture.componentRef.setInput('columns', [{ id: 'label', nameKey: 'LABEL' }])
  fixture.detectChanges()

  const userServiceMock = TestBed.inject(UserServiceMock)
  userServiceMock.permissionsTopic$.publish(PERMISSIONS)
  for (const action of subscribeTo) {
    fixture.componentInstance[action].subscribe(() => undefined)
  }
  return { fixture, component: fixture.componentInstance, userServiceMock }
}

export function setMenuInputs(fixture: ComponentFixture<DataListGridComponent>, inputs: MenuInputs): void {
  for (const [name, value] of Object.entries(inputs)) {
    fixture.componentRef.setInput(name as MenuInputName, value)
  }
}

export function readMenuItems(component: DataListGridComponent): Promise<MenuItem[]> {
  return firstValueFrom(component.gridMenuItems$)
}
