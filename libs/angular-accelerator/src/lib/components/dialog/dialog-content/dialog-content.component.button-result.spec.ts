import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed'
import { ChangeDetectionStrategy, Component, InjectionToken, Input, inject } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { DynamicDialogConfig, DynamicDialogRef } from '@openng/optimus-ui/dynamicdialog'
import { Observable, Subject, of } from 'rxjs'
import { DialogFooterHarness, provideTranslateTestingService } from '../../../../../testing'
import { AngularAcceleratorModule } from '../../../angular-accelerator.module'
import {
  DialogButtonClicked,
  DialogCustomButtonsDisabled,
  DialogPrimaryButtonDisabled,
  DialogResult,
  DialogSecondaryButtonDisabled,
  DialogState,
  DialogStateButtonClicked,
} from '../../../services/portal-dialog.service'
import { DialogFooterComponent } from '../dialog-footer/dialog-footer.component'
import { DialogContentComponent } from './dialog-content.component'

type ButtonAnswer = ReturnType<DialogButtonClicked['ocxDialogButtonClicked']>
type Answer = (state: DialogState<unknown>, content: { dialogResult: string }) => ButtonAnswer

@Component({ standalone: false, changeDetection: ChangeDetectionStrategy.Eager, template: `` })
class ResultContentComponent implements DialogResult<string> {
  @Input() dialogResult = 'abc'
}

@Component({ standalone: false, changeDetection: ChangeDetectionStrategy.Eager, template: `` })
class ClickContentComponent implements DialogButtonClicked {
  @Input() answer: Answer = () => true

  ocxDialogButtonClicked(state: DialogState<unknown>) {
    return this.answer(state, { dialogResult: '' })
  }
}

@Component({ standalone: false, changeDetection: ChangeDetectionStrategy.Eager, template: `` })
class ClickResultContentComponent implements DialogResult<string>, DialogButtonClicked {
  @Input() dialogResult = 'before click'
  @Input() answer: Answer = () => true

  ocxDialogButtonClicked(state: DialogState<unknown>) {
    return this.answer(state, this)
  }
}

const createStreams = () => ({
  primary: new Subject<boolean>(),
  secondary: new Subject<boolean>(),
  custom: new Subject<{ id: string; enabled: boolean }>(),
})
const STREAMS = new InjectionToken<ReturnType<typeof createStreams>>('streams')

@Component({ standalone: false, changeDetection: ChangeDetectionStrategy.Eager, template: `` })
class EnablingContentComponent
  implements DialogPrimaryButtonDisabled, DialogSecondaryButtonDisabled, DialogCustomButtonsDisabled
{
  private readonly streams = inject(STREAMS)
  primaryButtonEnabled = this.streams.primary
  secondaryButtonEnabled = this.streams.secondary
  customButtonEnabled = this.streams.custom
}

describe('DialogContentComponent button results', () => {
  let fixture: ComponentFixture<DialogContentComponent>
  let streams: ReturnType<typeof createStreams>
  const close = vi.fn()
  const serviceData = () => TestBed.inject(DynamicDialogConfig).data.portalDialogServiceData

  beforeEach(async () => {
    close.mockReset()
    streams = createStreams()
    await TestBed.configureTestingModule({
      declarations: [
        ResultContentComponent,
        ClickContentComponent,
        ClickResultContentComponent,
        EnablingContentComponent,
      ],
      imports: [AngularAcceleratorModule],
      providers: [
        { provide: DynamicDialogConfig, useValue: {} },
        { provide: DynamicDialogRef, useValue: { close } },
        { provide: STREAMS, useFactory: () => streams },
        provideTranslateTestingService({}),
      ],
    }).compileComponents()
  })

  function configure(component: unknown, componentData?: object) {
    TestBed.inject(DynamicDialogConfig).data = {
      component,
      componentData,
      config: { customButtons: [{ id: 'custom', key: 'CUSTOM', alignment: 'left' }] },
      portalDialogServiceData: {
        buttonClicked$: new Subject(),
        primaryButtonEnabled$: new Subject(),
        secondaryButtonEnabled$: new Subject(),
        customButtonEnabled$: new Subject(),
      },
    }
  }

  function open(component: unknown, componentData?: object) {
    configure(component, componentData)
    fixture = TestBed.createComponent(DialogContentComponent)
    fixture.detectChanges()
  }

  function click(button: DialogStateButtonClicked, result?: string) {
    serviceData().buttonClicked$.next({ button, result, id: undefined })
  }

  const closedWith = (button: string, result?: string) => [[{ button, result, id: undefined }]]

  it('given a content with a result, when the primary button is clicked, then the dialog closes with it', () => {
    open(ResultContentComponent)

    click('primary')

    expect(close.mock.calls).toStrictEqual(closedWith('primary', 'abc'))
  })

  it('given a content without result and handler, when a button is clicked, then the state is passed on', () => {
    open(undefined)

    click('secondary', 'from footer')

    expect(close.mock.calls).toStrictEqual(closedWith('secondary', 'from footer'))
  })

  it.each([undefined, true])(
    'given a handler answering %s without a result, when clicked, then the dialog closes with the state',
    async (answer) => {
      open(ClickContentComponent, { answer: () => answer })

      click('primary', 'from footer')

      await vi.waitFor(() => expect(close.mock.calls).toStrictEqual(closedWith('primary', 'from footer')))
    }
  )

  it.each([undefined, true])(
    'given a handler which changes the result and answers %s, when clicked, then the new result is returned',
    async (answer) => {
      const handler: Answer = (state, content) => {
        content.dialogResult = `${state.result}, after click`
        return answer
      }
      open(ClickResultContentComponent, { answer: handler })

      click('primary')

      await vi.waitFor(() => expect(close.mock.calls).toStrictEqual(closedWith('primary', 'before click, after click')))
    }
  )

  it.each([false, of(false)])(
    'given a handler answering %o first, when the button is clicked again, then only the second click closes',
    async (refusal) => {
      const answer = vi.fn<Answer>().mockReturnValueOnce(refusal).mockReturnValue(true)
      open(ClickContentComponent, { answer })

      click('primary', 'first')
      click('primary', 'second')

      await vi.waitFor(() => expect(close.mock.calls).toStrictEqual(closedWith('primary', 'second')))
    }
  )

  it('given a handler answering an observable, when it emits true, then the dialog closes', () => {
    const decision = new Subject<boolean>()
    open(ClickContentComponent, { answer: (): Observable<boolean> => decision })
    click('primary')

    decision.next(true)

    expect(close.mock.calls).toStrictEqual(closedWith('primary'))
  })

  it('given a handler answering a promise, when it resolves to true, then the dialog closes afterwards', async () => {
    let resolve: (value: boolean) => void = vi.fn()
    const decision = new Promise<boolean>((done) => (resolve = done))
    open(ClickContentComponent, { answer: () => decision })
    click('secondary')
    expect(close).not.toHaveBeenCalled()

    resolve(true)

    await vi.waitFor(() => expect(close.mock.calls).toStrictEqual(closedWith('secondary')))
  })

  async function openWithFooter() {
    configure(EnablingContentComponent)
    const footer = TestBed.createComponent(DialogFooterComponent)
    footer.detectChanges()
    fixture = TestBed.createComponent(DialogContentComponent)
    fixture.detectChanges()
    return TestbedHarnessEnvironment.harnessForFixture(footer, DialogFooterHarness)
  }

  it('given a primary enablement stream, when it emits false then true, then the button gets enabled', async () => {
    const footer = await openWithFooter()
    streams.primary.next(false)
    expect(await footer.getPrimaryButtonDisabled()).toBe(true)

    streams.primary.next(true)

    expect(await footer.getPrimaryButtonDisabled()).toBe(false)
  })

  it('given enablement streams without a value, when rendered, then all buttons are disabled', async () => {
    const footer = await openWithFooter()

    const custom = await footer.getCustomButton('custom')

    expect(await footer.getPrimaryButtonDisabled()).toBe(true)
    expect(await footer.getSecondaryButtonDisabled()).toBe(true)
    expect(await custom?.getDisabled()).toBe(true)
  })

  it('given a secondary and a custom stream, when they emit true, then those buttons get enabled', async () => {
    const footer = await openWithFooter()

    streams.secondary.next(true)
    streams.custom.next({ id: 'custom', enabled: true })

    const custom = await footer.getCustomButton('custom')
    expect(await footer.getSecondaryButtonDisabled()).toBe(false)
    expect(await custom?.getDisabled()).toBe(false)
  })

  it('given a destroyed dialog content, when streams emit and a button is clicked, then nothing happens', () => {
    open(EnablingContentComponent)
    const received: unknown[] = []
    serviceData().primaryButtonEnabled$.subscribe((value: unknown) => received.push(value))
    serviceData().secondaryButtonEnabled$.subscribe((value: unknown) => received.push(value))
    serviceData().customButtonEnabled$.subscribe((value: unknown) => received.push(value))
    fixture.destroy()

    streams.primary.next(true)
    streams.secondary.next(true)
    streams.custom.next({ id: 'custom', enabled: true })
    click('primary')
    serviceData().primaryButtonEnabled$.next('still listening')

    expect(received).toStrictEqual(['still listening'])
    expect(close).not.toHaveBeenCalled()
  })
})
