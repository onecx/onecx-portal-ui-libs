import { ComponentFixture, TestBed } from '@angular/core/testing'
import { BrowserAnimationsModule } from '@angular/platform-browser/animations'
import { TimelineModule } from '@openng/optimus-ui/timeline'
import { LifecycleHarness, TestbedHarnessEnvironment } from '../../../../testing'
import { LifecycleComponent, LifecycleStep } from './lifecycle.component'

const mockSteps: LifecycleStep[] = [
  {
    id: 'test1',
    title: 'Test 1',
  },
  {
    id: 'test2',
    title: 'Test 2',
    details: 'Test 2 description',
  },
  {
    id: 'test3',
    title: 'Test 3',
  },
]

async function setUpLifecycleComponent() {
  await TestBed.configureTestingModule({
    declarations: [LifecycleComponent],
    imports: [TimelineModule, BrowserAnimationsModule],
  }).compileComponents()

  const fixture = TestBed.createComponent(LifecycleComponent)
  const component = fixture.componentInstance
  fixture.detectChanges()
  const lifecycle = await TestbedHarnessEnvironment.harnessForFixture(fixture, LifecycleHarness)
  return { component, fixture, lifecycle }
}

describe('LifecycleComponent rendering steps', () => {
  it('should create', async () => {
    const { component, lifecycle } = await setUpLifecycleComponent()
    expect(component).toBeTruthy()
    expect(lifecycle).toBeTruthy()
  })

  it('should not render any initial lifecycle steps', async () => {
    const { lifecycle } = await setUpLifecycleComponent()
    const steps = await lifecycle.getSteps()
    expect(steps).toHaveLength(0)
  })

  it('should render given lifecycle steps', async () => {
    const { fixture, lifecycle } = await setUpLifecycleComponent()
    fixture.componentRef.setInput('steps', mockSteps)
    const steps = await lifecycle.getSteps()
    const highlightedSteps = await lifecycle.getHighlightedSteps()
    expect(steps).toHaveLength(3)
    expect(highlightedSteps).toHaveLength(0)
    for (const [index, step] of mockSteps.entries()) {
      expect(await steps[index].text()).toEqual(step.title + (step.details ?? ''))
    }
  })
})

describe('LifecycleComponent highlighting the active step', () => {
  it('should highlight a given lifecycle step', async () => {
    const { component, fixture, lifecycle } = await setUpLifecycleComponent()
    fixture.componentRef.setInput('steps', mockSteps)
    fixture.componentRef.setInput('activeStepId', 'test2')
    const steps = await lifecycle.getSteps()
    const highlightedSteps = await lifecycle.getHighlightedSteps()
    for (const [index, step] of mockSteps.entries()) {
      if (step.id == component.activeStepId()) {
        expect(await steps[index].hasClass('bg-primary')).toEqual(true)
      }
    }
    expect(steps).toHaveLength(3)
    expect(highlightedSteps).toHaveLength(1)
  })
})

describe('LifecycleComponent list semantics', () => {
  let fixture: ComponentFixture<LifecycleComponent>

  beforeEach(async () => {
    ;({ fixture } = await setUpLifecycleComponent())
    fixture.componentRef.setInput('steps', mockSteps)
    fixture.detectChanges()
  })

  it('should expose the steps as a list with one list item per step', () => {
    const list = fixture.nativeElement.querySelector('[role="list"]') as HTMLElement
    expect(list).toBeTruthy()
    expect(list.tagName.toLowerCase()).toBe('p-timeline')
    const items = Array.from(list.children).filter((child) => child.getAttribute('role') === 'listitem')
    expect(items).toHaveLength(3)
    expect(list.children).toHaveLength(3)
    expect(fixture.nativeElement.querySelectorAll('[role="listitem"]')).toHaveLength(3)
  })

  it('should hide the decorative timeline markers from assistive technology', () => {
    const markers = Array.from(fixture.nativeElement.querySelectorAll('.p-timeline-event-marker')) as HTMLElement[]
    expect(markers).toHaveLength(3)
    markers.forEach((marker) => expect(marker.getAttribute('aria-hidden')).toBe('true'))
  })
})

describe('LifecycleComponent current step indication', () => {
  let fixture: ComponentFixture<LifecycleComponent>

  beforeEach(async () => {
    ;({ fixture } = await setUpLifecycleComponent())
    fixture.componentRef.setInput('steps', mockSteps)
  })

  it('should mark only the active step as current step with a visible non-colour cue', () => {
    fixture.componentRef.setInput('activeStepId', 'test2')
    fixture.detectChanges()
    const items = Array.from(fixture.nativeElement.querySelectorAll('[role="listitem"]')) as HTMLElement[]
    // Counts every `aria-current` carrier per item: `querySelector` would only see the first and hide a duplicate.
    const currentCarrierCounts = items.map((item) => item.querySelectorAll('[aria-current]').length)
    expect(currentCarrierCounts).toEqual([0, 1, 0])
    expect(items[1].querySelector('[aria-current]')?.getAttribute('aria-current')).toBe('step')

    const activeCard = items[1].querySelector('.card') as HTMLElement
    expect(activeCard.classList).toContain('ocx-lifecycle-step-active')
    const icons = fixture.nativeElement.querySelectorAll('.ocx-lifecycle-current-icon')
    expect(icons).toHaveLength(1)
    expect(activeCard.querySelector('h2 .ocx-lifecycle-current-icon')?.getAttribute('aria-hidden')).toBe('true')
    expect(activeCard.querySelector('h2')?.textContent?.trim()).toBe('Test 2')

    // Pins the derived-colour invariant: the details text must sit inside the element carrying
    // `.ocx-lifecycle-step-active`, since that is the only element the SCSS derives the colour for.
    const details = activeCard.querySelector('p')
    expect(details?.closest('.ocx-lifecycle-step-active')).toBe(activeCard)
  })

  it('should not mark any step as current without an active step', () => {
    fixture.detectChanges()
    expect(fixture.nativeElement.querySelectorAll('[aria-current]')).toHaveLength(0)
    expect(fixture.nativeElement.querySelectorAll('.ocx-lifecycle-current-icon')).toHaveLength(0)
    expect(fixture.nativeElement.querySelectorAll('.ocx-lifecycle-step-active')).toHaveLength(0)
  })

  it('should not mark any step as current when activeStepId matches no step', () => {
    fixture.componentRef.setInput('activeStepId', 'unknown-step')
    fixture.detectChanges()
    expect(fixture.nativeElement.querySelectorAll('[aria-current]')).toHaveLength(0)
    expect(fixture.nativeElement.querySelectorAll('.ocx-lifecycle-current-icon')).toHaveLength(0)
    expect(fixture.nativeElement.querySelectorAll('.ocx-lifecycle-step-active')).toHaveLength(0)
  })
})

describe('LifecycleComponent step title heading levels', () => {
  it('should expose step titles as level 2 headings by default and allow configuring the level', async () => {
    const { fixture } = await setUpLifecycleComponent()
    fixture.componentRef.setInput('steps', mockSteps)
    fixture.detectChanges()
    const query = (selector: string) =>
      Array.from(fixture.nativeElement.querySelectorAll(selector)).map((h) => (h as HTMLElement).textContent?.trim())
    expect(query('h2')).toEqual(['Test 1', 'Test 2', 'Test 3'])

    fixture.componentRef.setInput('stepTitleHeadingLevel', 3)
    fixture.detectChanges()
    expect(query('h2')).toEqual([])
    expect(query('h3')).toEqual(['Test 1', 'Test 2', 'Test 3'])
  })
})
