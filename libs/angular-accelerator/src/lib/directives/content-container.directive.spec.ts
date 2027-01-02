// @vitest-environment jsdom
// jsdom rejects invalid class tokens the way browsers do; happy-dom ignores them.
import { CommonModule } from '@angular/common'
import { Component, signal } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { OcxContentContainerDirective } from './content-container.directive'

type Layout = 'horizontal' | 'vertical'
type Breakpoint = 'sm' | 'md' | 'lg' | 'xl'

@Component({
  standalone: false,
  template: `<div id="plain" ocxContentContainer [layout]="layout()" [breakpoint]="breakpoint()"></div>
    <div id="gap" class="gap-5" ocxContentContainer></div>
    <div id="row" class="flex-row" ocxContentContainer></div>
    <div id="rowReverse" class="flex-row-reverse" ocxContentContainer></div>
    <div id="colReverse" class="flex-col-reverse" ocxContentContainer></div>
    <div id="ownBreakpoint" class="lg:flex-row-reverse" ocxContentContainer></div>
    <div id="styled" ocxContentContainer [ngClass]="styles()"></div>`,
})
class HostComponent {
  layout = signal<Layout>('horizontal')
  breakpoint = signal<Breakpoint | undefined>('md')
  styles = signal<string | undefined>(undefined)
}

function render(layout: Layout = 'horizontal', breakpoint: Breakpoint | undefined = 'md') {
  const fixture = TestBed.createComponent(HostComponent)
  fixture.componentInstance.layout.set(layout)
  fixture.componentInstance.breakpoint.set(breakpoint)
  fixture.detectChanges()
  return fixture
}

function classes(fixture: ComponentFixture<HostComponent>, id: string): string[] {
  return [...fixture.nativeElement.querySelector(`#${id}`).classList].sort()
}

describe('OcxContentContainerDirective', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CommonModule],
      declarations: [HostComponent, OcxContentContainerDirective],
    })
  })

  it('given no options when rendered then the content stacks and turns into a row from md', () => {
    expect(classes(render(), 'plain')).toStrictEqual(['flex', 'flex-col', 'gap-3', 'md:flex-row'])
  })

  it('given a vertical layout when rendered then the content never turns into a row', () => {
    expect(classes(render('vertical'), 'plain')).toStrictEqual(['flex', 'flex-col', 'gap-3'])
  })

  it('given a breakpoint when rendered then the row starts at that breakpoint', () => {
    expect(classes(render('horizontal', 'lg'), 'plain')).toStrictEqual(['flex', 'flex-col', 'gap-3', 'lg:flex-row'])
  })

  it('given an undefined breakpoint when rendered then md is used', () => {
    const fixture = render('horizontal', 'lg')

    fixture.componentInstance.breakpoint.set(undefined)
    fixture.detectChanges()

    expect(classes(fixture, 'plain')).toStrictEqual(['flex', 'flex-col', 'gap-3', 'md:flex-row'])
  })

  it('given a rendered container when the breakpoint changes then only the new row class remains', () => {
    const fixture = render('horizontal', 'sm')

    fixture.componentInstance.breakpoint.set('xl')
    fixture.detectChanges()

    expect(classes(fixture, 'plain')).toStrictEqual(['flex', 'flex-col', 'gap-3', 'xl:flex-row'])
  })

  it('given a horizontal container when the layout becomes vertical then the row class is removed', () => {
    const fixture = render()

    fixture.componentInstance.layout.set('vertical')
    fixture.detectChanges()

    expect(classes(fixture, 'plain')).toStrictEqual(['flex', 'flex-col', 'gap-3'])
  })

  it('given an own gap class when rendered then it replaces the default gap', () => {
    expect(classes(render(), 'gap')).toStrictEqual(['flex', 'flex-col', 'gap-5', 'md:flex-row'])
  })

  it.each([
    ['row', 'flex-row'],
    ['rowReverse', 'flex-row-reverse'],
    ['colReverse', 'flex-col-reverse'],
  ])('given an own direction on %s when rendered then the default direction is dropped', (id, direction) => {
    expect(classes(render(), id)).toStrictEqual(['flex', direction, 'gap-3', 'md:flex-row'].sort())
  })

  it('given an own responsive reverse direction when rendered then it is kept', () => {
    expect(classes(render(), 'ownBreakpoint')).toContain('lg:flex-row-reverse')
  })

  it('given bound styles when they change then they are kept and the row class stays', () => {
    const fixture = render()

    fixture.componentInstance.styles.set('gap-8')
    fixture.detectChanges()

    expect(classes(fixture, 'styled')).toContain('gap-8')
    expect(classes(fixture, 'styled')).toContain('md:flex-row')
  })
})
