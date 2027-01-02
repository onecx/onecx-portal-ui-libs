import { ChangeDetectionStrategy, Component } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { DynamicDialogConfig, DynamicDialogRef } from '@openng/optimus-ui/dynamicdialog'
import { Subject } from 'rxjs'
import { provideTranslateTestingService } from '../../../../../testing'
import { AngularAcceleratorModule } from '../../../angular-accelerator.module'
import { DialogContentComponent } from './dialog-content.component'

@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<ocx-dialog-content><div class="projected">Projected body</div></ocx-dialog-content>`,
})
class ProjectingHostComponent {}

@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<span class="dialogMessageText">Text without id</span>`,
})
class MessageWithoutIdComponent {}

/** Reports size changes only for the elements which are observed, like the browser does. */
class ResizeObserverDouble {
  static instances: ResizeObserverDouble[] = []
  readonly observed = new Set<Element>()

  constructor(private readonly callback: () => void) {
    ResizeObserverDouble.instances.push(this)
  }

  observe(element: Element) {
    this.observed.add(element)
  }

  disconnect() {
    this.observed.clear()
  }

  static resize(element: Element) {
    ResizeObserverDouble.instances.filter((o) => o.observed.has(element)).forEach((o) => o.callback())
  }
}

type Size = { scrollHeight: number; scrollWidth: number }
const fitting: Size = { scrollHeight: 100, scrollWidth: 200 }
const tooHigh: Size = { scrollHeight: 300, scrollWidth: 200 }
const tooWide: Size = { scrollHeight: 100, scrollWidth: 400 }
const sizeNames = ['clientHeight', 'clientWidth', 'scrollHeight', 'scrollWidth'] as const

function defineSize(target: object, size: Size) {
  const values = { clientHeight: 100, clientWidth: 200, ...size }
  sizeNames.forEach((name) => Object.defineProperty(target, name, { configurable: true, get: () => values[name] }))
}

describe('DialogContentComponent accessibility', () => {
  let fixture: ComponentFixture<DialogContentComponent>
  let container: HTMLElement

  beforeEach(async () => {
    ResizeObserverDouble.instances = []
    vi.stubGlobal('ResizeObserver', ResizeObserverDouble)
    await TestBed.configureTestingModule({
      declarations: [ProjectingHostComponent, MessageWithoutIdComponent],
      imports: [AngularAcceleratorModule],
      providers: [
        { provide: DynamicDialogConfig, useValue: {} },
        DynamicDialogRef,
        provideTranslateTestingService({ en: { OCX_BUTTON_DIALOG: { CONTENT_REGION: 'Dialog content' } } }),
      ],
    }).compileComponents()
    container = document.createElement('div')
    container.setAttribute('role', 'dialog')
    container.setAttribute('aria-labelledby', 'title-id')
    document.body.appendChild(container)
  })

  afterEach(() => {
    container.remove()
    sizeNames.forEach((name) => Reflect.deleteProperty(HTMLElement.prototype, name))
    vi.unstubAllGlobals()
  })

  function open(config: Partial<DynamicDialogConfig>, data: object = {}, parent = container) {
    Object.assign(TestBed.inject(DynamicDialogConfig), config, {
      data: { portalDialogServiceData: { buttonClicked$: new Subject() }, ...data },
    })
    fixture = TestBed.createComponent(DialogContentComponent)
    parent.appendChild(fixture.nativeElement)
    fixture.detectChanges()
  }

  const find = (selector: string) => fixture.nativeElement.querySelector(selector) as HTMLElement
  const region = () => find('.buttonDialogScrollableContent')
  const regionAttributes = () => ['tabindex', 'role', 'aria-label'].map((name) => region().getAttribute(name))

  function resize(element: Element, size: Size) {
    defineSize(region(), size)
    ResizeObserverDouble.resize(element)
    fixture.detectChanges()
  }

  it.each([{ header: 'Edit item' }, { header: 'Edit item', showHeader: true }])(
    'given a dialog content with a shown title %o, when rendered, then the title stays the name of the dialog',
    (config) => {
      open(config, { dialogAriaLabel: 'Dialog' })

      expect(container.getAttribute('aria-labelledby')).toBe('title-id')
      expect(container.hasAttribute('aria-label')).toBe(false)
    }
  )

  it.each([{ header: undefined }, { header: '  ' }, { header: 'Edit item', showHeader: false }])(
    'given a dialog without a visible title %o, when rendered, then it is named by the aria label',
    (config) => {
      open(config, { dialogAriaLabel: 'Delete confirmation' })

      expect(container.getAttribute('aria-label')).toBe('Delete confirmation')
      expect(container.hasAttribute('aria-labelledby')).toBe(false)
    }
  )

  it('given an explicit ariaLabelledBy, when a dialog without title is rendered, then no aria label is set', () => {
    open({ ariaLabelledBy: 'custom-id' }, { dialogAriaLabel: 'Delete confirmation' })

    expect(container.hasAttribute('aria-label')).toBe(false)
    expect(container.getAttribute('aria-labelledby')).toBe('title-id')
  })

  it('given no aria label, when a dialog without title is rendered, then its attributes stay', () => {
    open({})

    expect(container.hasAttribute('aria-label')).toBe(false)
    expect(container.getAttribute('aria-labelledby')).toBe('title-id')
  })

  it('given a dialog without data, when rendered, then its attributes stay', () => {
    fixture = TestBed.createComponent(DialogContentComponent)
    container.appendChild(fixture.nativeElement)

    fixture.detectChanges()

    expect(container.hasAttribute('aria-label')).toBe(false)
  })

  it('given no dialog container around the content, when rendered, then nothing outside is labelled', () => {
    const plain = document.createElement('div')

    open({}, { dialogAriaLabel: 'Delete confirmation' }, plain)

    expect(plain.hasAttribute('aria-label')).toBe(false)
    expect(container.hasAttribute('aria-label')).toBe(false)
  })

  it('given a message content, when rendered, then the dialog is described by the message', () => {
    open({ header: 'Edit item' }, { componentData: { message: 'Really delete?' } })

    const message = find('.dialogMessageText')
    expect(message.textContent).toBe('Really delete?')
    expect(container.getAttribute('aria-describedby')).toBe(message.id)
  })

  it('given a message element without an id, when rendered, then the dialog gets no description', () => {
    open({ header: 'Edit item' }, { component: MessageWithoutIdComponent })

    expect(container.hasAttribute('aria-describedby')).toBe(false)
  })

  it('given projected content, when rendered, then it is part of the scroll region', () => {
    const host = TestBed.createComponent(ProjectingHostComponent)

    host.detectChanges()

    const projected = host.nativeElement.querySelector('.buttonDialogScrollableContent .projected')
    expect(projected.textContent).toBe('Projected body')
  })

  it.each([tooHigh, tooWide])(
    'given fitting content, when the region is resized to overflow with %o, then it is a focusable, named region',
    (size) => {
      open({ header: 'Edit item' })

      resize(region(), size)

      expect(regionAttributes()).toStrictEqual(['0', 'region', 'Dialog content'])
    }
  )

  it('given fitting content, when rendered, then the region is neither focusable nor named', () => {
    open({ header: 'Edit item' })

    expect(regionAttributes()).toStrictEqual([null, null, null])
  })

  it('given dialog data without any content component, when rendered, then the dialog body stays empty', () => {
    TestBed.inject(DynamicDialogConfig).data = { portalDialogServiceData: { buttonClicked$: new Subject() } }
    fixture = TestBed.createComponent(DialogContentComponent)
    fixture.componentInstance.dialogData = { config: {}, componentData: {} }

    fixture.detectChanges()

    expect(region().textContent?.trim()).toBe('')
  })

  it('given a shown message, when the content is loaded again, then the message is shown only once', () => {
    open({ header: 'Edit item' }, { componentData: { message: 'Really delete?' } })

    fixture.componentInstance.loadComponent()
    fixture.detectChanges()

    expect(fixture.nativeElement.querySelectorAll('.dialogMessageText')).toHaveLength(1)
  })

  it('given fitting content, when the content grows, then the region becomes focusable', () => {
    open({ header: 'Edit item' })

    resize(region().firstElementChild as Element, tooHigh)

    expect(region().getAttribute('tabindex')).toBe('0')
  })

  it('given an overflowing region, when the content fits again, then it is neither focusable nor named', () => {
    open({ header: 'Edit item' })
    resize(region(), tooHigh)

    resize(region(), fitting)

    expect(regionAttributes()).toStrictEqual([null, null, null])
  })

  it('given a browser without ResizeObserver, when overflowing content is rendered, then it is focusable', () => {
    vi.stubGlobal('ResizeObserver', undefined)
    defineSize(HTMLElement.prototype, tooHigh)

    open({ header: 'Edit item' })

    expect(region().getAttribute('tabindex')).toBe('0')
  })

  it('given an open dialog content, when it is destroyed, then no size is observed anymore', () => {
    open({ header: 'Edit item' })

    fixture.destroy()

    expect(ResizeObserverDouble.instances.map((observer) => observer.observed.size)).toStrictEqual([0])
  })
})
