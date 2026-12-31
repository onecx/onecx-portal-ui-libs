import { Component } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { BrowserAnimationsModule } from '@angular/platform-browser/animations'
import { provideRouter } from '@angular/router'
import { provideUserServiceMock } from '@onecx/angular-integration-interface/mocks'
import { HAS_PERMISSION_CHECKER } from '@onecx/angular-utils'
import { UserService } from '@onecx/angular-integration-interface'
import { AngularAcceleratorModule } from '../../angular-accelerator.module'
import { AngularAcceleratorOptimusModule } from '../../angular-accelerator-optimus.module'
import { ColumnType } from '../../model/column-type.model'
import { DataTableComponent } from './data-table.component'
import { provideTranslateTestingService } from '../../../../testing'

vi.setConfig({ testTimeout: 60000, hookTimeout: 60000 })

@Component({ standalone: false, template: '' })
class TestRouteComponent {}

const TRANSLATIONS = {
  en: {
    OCX_DATA_TABLE: {
      EXPAND_ROW_ARIA_LABEL: 'Toggle row details: {{row}}',
      EXPANDED_ROW: 'Toggle row details. Current state: Expanded',
      COLLAPSED_ROW: 'Toggle row details. Current state: Collapsed',
    },
  },
}

const ROW_ID = '195ee34e-41c6-47b7-8fc4-3f245dee7651'

async function givenAnExpandableTable(
  columns: any[],
  rows: any[],
  rowLabelField: string
): Promise<ComponentFixture<DataTableComponent>> {
  await TestBed.configureTestingModule({
    declarations: [DataTableComponent, TestRouteComponent],
    imports: [AngularAcceleratorOptimusModule, BrowserAnimationsModule, AngularAcceleratorModule],
    providers: [
      provideTranslateTestingService(TRANSLATIONS),
      provideUserServiceMock(),
      provideRouter([{ path: '**', component: TestRouteComponent }]),
      { provide: HAS_PERMISSION_CHECKER, useExisting: UserService },
    ],
  }).compileComponents()

  const fixture = TestBed.createComponent(DataTableComponent)
  const component = fixture.componentInstance
  component.columns = columns
  component.rows.set(rows)
  fixture.componentRef.setInput('rowLabelField', rowLabelField)
  fixture.componentRef.setInput('expandable', true)
  component.parentTemplates.set([{ getType: () => 'expansion' } as any])
  fixture.detectChanges()
  return fixture
}

function givenRowsWithoutALabel() {
  return givenAnExpandableTable(
    [{ id: 'secret', columnType: ColumnType.TRANSLATION_KEY, nameKey: 'S' }],
    [{ id: ROW_ID, secret: 'hidden value' }],
    'missingLabel'
  )
}

function toggleButtons(fixture: ComponentFixture<DataTableComponent>): HTMLElement[] {
  return Array.from(fixture.nativeElement.querySelectorAll('td[name="expansion-column"] button')) as HTMLElement[]
}

function toggleLabels(fixture: ComponentFixture<DataTableComponent>, attribute = 'aria-label'): (string | null)[] {
  return toggleButtons(fixture).map((button) => button.getAttribute(attribute))
}

describe('DataTableComponent expand toggle label', () => {
  describe('named after the row label', () => {
    it('given a row whose label column has a value, when the expansion column is rendered, then the toggle is named with that row label', async () => {
      const fixture = await givenAnExpandableTable(
        [{ id: 'name', columnType: ColumnType.STRING, nameKey: 'N' }],
        [{ id: 'r1', name: 'First row' }],
        'name'
      )

      expect(toggleLabels(fixture)).toEqual(['Toggle row details: First row'])
      expect(toggleLabels(fixture, 'title')).toEqual(['Toggle row details: First row'])
    })
  })

  describe('falling back to the row state', () => {
    it('given a row without any label column value, when the expansion column is rendered, then the toggle reports the collapsed state without the row id', async () => {
      const fixture = await givenRowsWithoutALabel()

      const labels = toggleLabels(fixture)
      expect(labels).toEqual(['Toggle row details. Current state: Collapsed'])
      expect(labels[0]).not.toContain(ROW_ID)
    })

    it('given a row without any label column value, when the row is expanded, then the toggle reports the expanded state without the row id', async () => {
      const fixture = await givenRowsWithoutALabel()
      toggleButtons(fixture)[0]?.click()
      fixture.detectChanges()

      const labels = toggleLabels(fixture)
      expect(labels).toEqual(['Toggle row details. Current state: Expanded'])
      expect(labels[0]).not.toContain(ROW_ID)
    })
  })
})
