import { ComponentFixture, TestBed } from '@angular/core/testing'
import { NoopAnimationsModule } from '@angular/platform-browser/animations'
import { ActivatedRoute, RouterModule } from '@angular/router'
import { Component, ChangeDetectionStrategy } from '@angular/core'
import { TranslateService } from '@ngx-translate/core'
import { UserService } from '@onecx/angular-integration-interface'
import { DataViewStateService } from '../../services/data-view-state.service'
import {
  provideAppStateServiceMock,
  provideUserServiceMock,
  UserServiceMock,
} from '@onecx/angular-integration-interface/mocks'
import { ensureIntersectionObserverMockExists, ensureOriginMockExists } from '@onecx/angular-testing'
import { HAS_PERMISSION_CHECKER } from '@onecx/angular-utils'
import { TooltipStyle } from '@openng/optimus-ui/tooltip'
import { provideTranslateTestingService } from '@onecx/angular-testing'
import { AngularAcceleratorOptimusModule } from '../../angular-accelerator-optimus.module'
import { AngularAcceleratorModule } from '../../angular-accelerator.module'
import { DataListGridComponent } from './data-list-grid.component'
import { MAX_ROW_LABEL_LENGTH } from '../../utils/row-action-label.utils'

ensureOriginMockExists()
ensureIntersectionObserverMockExists()

@Component({ standalone: false, changeDetection: ChangeDetectionStrategy.Eager, template: '' })
class TestRouteComponent {}

const TRANSLATIONS = {
  en: {
    OCX_DATA_LIST_GRID: {
      ROW_ACTION_ARIA_LABEL: '{{action}}: {{row}}',
      MORE_ACTIONS_ARIA_LABEL: 'More actions',
      MENU: { VIEW: 'View', EDIT: 'Edit', DELETE: 'Delete', DEFAULT: 'Action' },
    },
  },
  de: {
    OCX_DATA_LIST_GRID: {
      ROW_ACTION_ARIA_LABEL: '{{action}}: {{row}}',
      MORE_ACTIONS_ARIA_LABEL: 'Weitere Aktionen',
      MENU: { VIEW: 'Anzeigen', EDIT: 'Bearbeiten', DELETE: 'Löschen', DEFAULT: 'Aktion' },
    },
  },
}

async function givenAListGridWithLabel(label: string): Promise<ComponentFixture<DataListGridComponent>> {
  await TestBed.configureTestingModule({
    declarations: [DataListGridComponent, TestRouteComponent],
    imports: [
      AngularAcceleratorOptimusModule,
      AngularAcceleratorModule,
      RouterModule.forRoot([{ path: '**', component: TestRouteComponent }]),
      NoopAnimationsModule,
    ],
    providers: [
      provideTranslateTestingService(TRANSLATIONS),
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => '1' } } } },
      provideUserServiceMock(),
      provideAppStateServiceMock(),
      TooltipStyle,
      { provide: HAS_PERMISSION_CHECKER, useExisting: UserService },
      DataViewStateService,
    ],
  }).compileComponents()

  const fixture = TestBed.createComponent(DataListGridComponent)
  const component = fixture.componentInstance
  TestBed.inject(TranslateService).use('en')
  TestBed.inject(UserServiceMock).permissionsTopic$.publish(['VIEW', 'EDIT', 'DELETE'])
  fixture.componentRef.setInput('layout', 'list')
  fixture.componentRef.setInput('columns', [{ id: 'name' }])
  fixture.componentRef.setInput('titleLineId', 'name')
  fixture.componentRef.setInput('data', [{ id: 'r1', name: label }])
  fixture.componentRef.setInput('editPermission', 'EDIT')
  component.editItem.subscribe(() => undefined)
  fixture.autoDetectChanges()
  await fixture.whenStable()
  return fixture
}

function actionButtonLabels(fixture: ComponentFixture<DataListGridComponent>): (string | null)[] {
  const buttons = Array.from(
    fixture.nativeElement.querySelectorAll('[name="data-list-action-button"]')
  ) as HTMLElement[]
  return buttons.map((button) => button.getAttribute('aria-label'))
}

describe('DataListGridComponent row label truncation', () => {
  describe('of an over-long label', () => {
    it('given a label longer than the maximum length, when the action buttons render, then its accessible name is truncated to exactly the maximum length', async () => {
      const longLabel = `${'B'.repeat(MAX_ROW_LABEL_LENGTH + 50)}${'A'.repeat(MAX_ROW_LABEL_LENGTH - 1)}`
      const fixture = await givenAListGridWithLabel(longLabel)
      const expectedRowLabel = `${'B'.repeat(MAX_ROW_LABEL_LENGTH - 1)}…`

      expect(fixture.componentInstance.rowLabel({ id: 'r1', name: longLabel })).toBe(expectedRowLabel)
      expect(fixture.componentInstance.rowLabel({ id: 'r1', name: longLabel })).toHaveLength(MAX_ROW_LABEL_LENGTH)
      expect(actionButtonLabels(fixture)).toEqual([`Edit: ${expectedRowLabel}`])
    })
  })

  describe('of a short label', () => {
    it('given a label shorter than the maximum length, when it is resolved, then it is returned unchanged with collapsed whitespace', async () => {
      const fixture = await givenAListGridWithLabel('  First   item  ')

      expect(fixture.componentInstance.rowLabel({ id: 'r1', name: '  First   item  ' })).toBe('First item')
    })
  })
})
