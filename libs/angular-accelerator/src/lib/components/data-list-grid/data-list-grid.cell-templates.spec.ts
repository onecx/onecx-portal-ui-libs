import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed'
import { Component, computed, signal } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { firstValueFrom } from 'rxjs'
import { DataListGridHarness } from '../../../../testing/data-list-grid.harness'
import { AngularAcceleratorModule } from '../../angular-accelerator.module'
import { ColumnType } from '../../model/column-type.model'
import { DataListGridComponent } from './data-list-grid.component'
import { rankColumn, setupDataListGridTests, stabilize } from './data-list-grid.spec-setup'

@Component({
  imports: [AngularAcceleratorModule],
  template: `
    <ng-template #custom let-row="rowObject">Custom rank: {{ row.rank }}</ng-template>
    <ocx-data-list-grid
      layout="list"
      [data]="rows"
      [columns]="columns()"
      [listValueTemplate]="useExplicitTemplate() ? custom : undefined"
      [dateListValueTemplate]="typedOverride() === columnType.DATE ? custom : undefined"
      [numberListValueTemplate]="typedOverride() === columnType.NUMBER ? custom : undefined"
      [relativeDateListValueTemplate]="typedOverride() === columnType.RELATIVE_DATE ? custom : undefined"
      [translationKeyListValueTemplate]="typedOverride() === columnType.TRANSLATION_KEY ? custom : undefined"
      [stringListValueTemplate]="typedOverride() === columnType.STRING ? custom : undefined"
    >
      @if (!typedOverride()) {
        <ng-template #listValue let-row="rowObject">Projected rank: {{ row.rank }}</ng-template>
      }
    </ocx-data-list-grid>
  `,
})
class CellTemplateHost {
  columnType = ColumnType
  typedOverride = signal<ColumnType | undefined>(undefined)
  useExplicitTemplate = signal(false)
  rows = [{ id: 'one', rank: 1 }]
  columns = computed(() => [rankColumn(this.typedOverride() ?? ColumnType.NUMBER)])
}

async function renderedCell<T>(host: ComponentFixture<T>) {
  await stabilize(host)
  const harness = await TestbedHarnessEnvironment.harnessForFixture(host, DataListGridHarness)
  await harness.getDefaultListItems()
  const element: HTMLElement = host.nativeElement
  return element.querySelector('dd')?.textContent?.trim()
}

describe('DataListGridComponent cell templates', () => {
  beforeEach(setupDataListGridTests)

  it.each(Object.values(ColumnType))(
    'given a %s column, when an explicit cell template is supplied, then it overrides the built-in template',
    async (type) => {
      const host = TestBed.createComponent(CellTemplateHost)
      host.componentInstance.typedOverride.set(type)

      const text = await renderedCell(host)

      expect(text).toBe('Custom rank: 1')
    }
  )

  it('given no explicit list cell template, when resolving a cell, then it uses the projected template', async () => {
    const host = TestBed.createComponent(CellTemplateHost)

    const text = await renderedCell(host)

    expect(text).toBe('Projected rank: 1')
  })

  it('given a projected list cell and an explicit template, when resolving a cell, then the explicit template takes precedence', async () => {
    const host = TestBed.createComponent(CellTemplateHost)
    host.componentInstance.useExplicitTemplate.set(true)

    const text = await renderedCell(host)

    expect(text).toBe('Custom rank: 1')
  })

  it.each(Object.values(ColumnType))(
    'given a %s column before its view is initialized, when resolving a cell template, then no template is returned',
    async (type) => {
      const grid = TestBed.runInInjectionContext(() => new DataListGridComponent())
      const template = firstValueFrom(grid.getTemplate(rankColumn(type)))

      TestBed.tick()

      await expect(template).resolves.toBeNull()
    }
  )
})
