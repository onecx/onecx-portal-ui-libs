import { ChangeDetectionStrategy, Component } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { OcxContentDirective } from './content.directive'

@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<div id="first" [ocxContent]="title" [ocxContentHeadingLevel]="level"><span>Body</span></div>`,
})
class HostComponent {
  title = 'Details'
  level = 2
}

@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<div ocxContent="One"></div>
    <div ocxContent="Two"></div>
    <div ocxContent="Three"></div>`,
})
class ThreeCardsComponent {}

@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<div ocxContent><span>Body</span></div>`,
})
class UntitledComponent {}

describe('OcxContentDirective', () => {
  let fixture: ComponentFixture<HostComponent>
  let card: HTMLElement

  function render(changes: Partial<HostComponent>) {
    Object.assign(fixture.componentInstance, changes)
    fixture.detectChanges()
  }

  const titles = () => card.querySelectorAll('[role="heading"]')

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [OcxContentDirective, HostComponent, ThreeCardsComponent, UntitledComponent],
    })
    fixture = TestBed.createComponent(HostComponent)
    card = fixture.nativeElement.querySelector('#first')
  })

  it('given a content area when rendered then it is styled as a card', () => {
    render({})

    expect(card.classList.contains('ocx-card')).toBe(true)
  })

  it('given a title when rendered then it is shown as a level 2 heading above the content', () => {
    render({})

    const title = card.firstElementChild
    expect(title?.matches('p.font-medium.text-lg[role="heading"]')).toBe(true)
    expect(title?.textContent).toBe('Details')
    expect(title?.getAttribute('aria-level')).toBe('2')
  })

  it('given a heading level when rendered then the title has that level', () => {
    render({ level: 3 })

    expect(titles()[0].getAttribute('aria-level')).toBe('3')
  })

  it('given a heading level out of range when rendered then the level is limited to 6', () => {
    render({ level: 9 })

    expect(titles()[0].getAttribute('aria-level')).toBe('6')
  })

  it('given no title when rendered then no title is added', () => {
    const untitled = TestBed.createComponent(UntitledComponent)

    untitled.detectChanges()

    expect(untitled.nativeElement.querySelector('div').innerHTML).toBe('<span>Body</span>')
  })

  it('given a shown title when the title and level change then the same heading is updated', () => {
    render({})
    const title = titles()[0]

    render({ title: 'Summary', level: 4 })

    expect(Array.from(titles())).toStrictEqual([title])
    expect(title.textContent).toBe('Summary')
    expect(title.getAttribute('aria-level')).toBe('4')
  })

  it('given a shown title when it is cleared then the title is removed and the card stays', () => {
    render({})

    render({ title: '' })

    expect(titles()).toHaveLength(0)
    expect(card.classList.contains('ocx-card')).toBe(true)
  })

  it('given several titled content areas when rendered then every title has its own id', () => {
    const cards = TestBed.createComponent(ThreeCardsComponent)

    cards.detectChanges()

    const headings = Array.from<HTMLElement>(cards.nativeElement.querySelectorAll('[role="heading"]'))
    expect(new Set(headings.map((heading) => heading.id)).size).toBe(3)
  })
})
