import { ComponentFixture } from '@angular/core/testing'
import { FilterViewComponent } from './filter-view.component'
import { setupFilterView } from './filter-view.spec-setup'

// Split out of filter-view.component.spec.ts to keep that legacy file from growing
// (Clean Code Guardrail: no net growth of an already over-limit file).
describe('FilterViewComponent template dispatch', () => {
  let fixture: ComponentFixture<FilterViewComponent>

  beforeEach(async () => {
    fixture = await setupFilterView()
  })

  it('should ignore a template type that collides with an inherited Object property name', () => {
    const templates = [{ getType: () => 'toString', template: {} }] as any

    expect(() => {
      fixture.componentRef.setInput('templates', templates)
      fixture.detectChanges()
    }).not.toThrow()
    expect(fixture.componentInstance.filterViewNoSelection()).toBeUndefined()
  })
})
