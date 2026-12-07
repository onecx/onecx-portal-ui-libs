import { By } from '@angular/platform-browser'
import 'jest-canvas-mock'
import { ColumnType } from '../../model/column-type.model'
import { setupGroupByCountDiagram } from './testing/group-by-count-diagram-test-setup.harness'

describe('GroupByCountDiagramComponent wiring', () => {
  const sourceData = [{ testNumber: 'test0' }, { testNumber: 'test1' }]

  const inputColumn = { columnType: ColumnType.STRING, id: 'testNumber' }

  it('given an ocx-group-by-count-diagram, when the embedded diagram emits dataSelected, then the component emits dataSelected with the same value', async () => {
    const { fixture, component } = await setupGroupByCountDiagram({
      data: sourceData,
      column: inputColumn,
      sumKey: 'Total',
    })
    let selectedValue: number | undefined

    component.dataSelected.subscribe((value) => (selectedValue = value))

    fixture.debugElement.query(By.css('p-chart')).triggerEventHandler('onDataSelect', [{}, {}])

    expect(selectedValue).toBe(2)
  })

  it('given an ocx-group-by-count-diagram with customLegends enabled, when the pie diagram renders, then the embedded diagram shows the custom legend', async () => {
    const { fixture } = await setupGroupByCountDiagram({
      data: sourceData,
      column: inputColumn,
      sumKey: 'Total',
    })

    fixture.componentRef.setInput('customLegends', true)
    fixture.detectChanges()

    const customLegend = fixture.nativeElement.querySelector('.custom-legends-container')

    expect(customLegend).not.toBeNull()
    expect(customLegend.textContent).toContain('test0')
    expect(customLegend.textContent).toContain('test1')
  })
})
