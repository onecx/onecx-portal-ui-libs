import { ChangeDetectionStrategy, ChangeDetectorRef, Component, inject } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { FormControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms'
import { Observable } from 'rxjs'
import { By } from '@angular/platform-browser'
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed'
import type { HarnessLoader } from '@angular/cdk/testing'
import { OcxFormFieldHarness, provideTranslateTestingService } from '../../../../testing'
import { FormFieldErrorComponent } from './form-field-error.component'
import { OcxFormFieldDirective } from './form-field.directive'
import { OcxFormDirective } from './form.directive'

/**
 * A reactive form with one required field and its error text, without a submit handler. These specs drive the
 * control directly, the way an async validator or a server response does.
 */
@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [ReactiveFormsModule, OcxFormDirective, OcxFormFieldDirective, FormFieldErrorComponent],
  template: `
    <form [formGroup]="form" ocxForm>
      <label for="name">Name</label>
      <input id="name" formControlName="name" ocxFormField #name="ocxFormField" />
      <ocx-form-field-error [field]="name" [messages]="messages"></ocx-form-field-error>
      <button type="submit">Save</button>
    </form>
  `,
})
class ControlFormComponent {
  form = inject(FormBuilder).group({ name: ['', Validators.required] })
  messages: Record<string, string> = { required: 'Name is required' }
}

/**
 * The directive marks itself for check on every control state change, so an app on the default change detection
 * strategy sees the new aria state. The spy proves the subscription, because the Eager test component would
 * render the new state anyway.
 */
function spyOnMarkForCheck(fixture: ComponentFixture<ControlFormComponent>) {
  const directive = fixture.debugElement.query(By.directive(OcxFormFieldDirective)).injector.get(OcxFormFieldDirective)
  const cdr = (directive as unknown as { cdr: ChangeDetectorRef }).cdr
  return jest.spyOn(cdr, 'markForCheck').mockClear()
}

describe('form field marks itself for check on control state changes', () => {
  let fixture: ComponentFixture<ControlFormComponent>
  let component: ControlFormComponent
  let loader: HarnessLoader

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ControlFormComponent],
      providers: [provideTranslateTestingService({})],
    }).compileComponents()
    fixture = TestBed.createComponent(ControlFormComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
    loader = TestbedHarnessEnvironment.loader(fixture)
  })

  const submit = async () => {
    fixture.nativeElement.querySelector('button').click()
    fixture.detectChanges()
    await fixture.whenStable()
    fixture.detectChanges()
  }

  const field = () => loader.getHarness(OcxFormFieldHarness.with({ id: 'name' }))
  const name = () => component.form.controls.name

  it('when the value changes', async () => {
    await submit()
    const spy = spyOnMarkForCheck(fixture)
    name().setValue('Jane')
    await fixture.whenStable()
    expect(spy).toHaveBeenCalled()
    expect(await (await field()).isInvalid()).toBe(false)
    expect(await (await field()).getErrorText()).toBeNull()
  })

  it('when the status changes', async () => {
    name().setValue('Jane')
    await submit()
    expect(await (await field()).isInvalid()).toBe(false)
    const spy = spyOnMarkForCheck(fixture)
    name().setErrors({ required: true })
    name().markAsTouched()
    await fixture.whenStable()
    expect(spy).toHaveBeenCalled()
    expect(await (await field()).isInvalid()).toBe(true)
    expect(await (await field()).getErrorText()).toBe('Name is required')
  })

  it('when the form is submitted', async () => {
    // the control events do not fire on submit: only the directive's ngSubmit subscription refreshes the view
    const spy = spyOnMarkForCheck(fixture)
    await submit()
    expect(spy).toHaveBeenCalled()
    expect(await (await field()).isInvalid()).toBe(true)
    expect(await (await field()).getErrorText()).toBe('Name is required')
  })

  it('when the form is reset after a submit', async () => {
    await submit()
    expect(await (await field()).isInvalid()).toBe(true)
    const spy = spyOnMarkForCheck(fixture)
    component.form.reset()
    await fixture.whenStable()
    // reset() emits the control's FormResetEvent; the directive drops the submission and re-renders
    expect(spy).toHaveBeenCalled()
    expect(await (await field()).isInvalid()).toBe(false)
    expect(await (await field()).getErrorText()).toBeNull()
  })

  it('keeps a shown error when a pristine control receives a programmatic setValue', async () => {
    // The reviewer scenario: the form was submitted while the untouched field stayed pristine (no blur, no
    // marking of each control). A later programmatic setValue (app code, an async validator result) must not
    // hide the shown error.
    await submit()
    expect(await (await field()).isInvalid()).toBe(true)
    // the submission flag survives a value change that keeps the control pristine and invalid
    name().setValue(null)
    await fixture.whenStable()
    expect(name().pristine).toBe(true)
    expect(await (await field()).isInvalid()).toBe(true)
    expect(await (await field()).getErrorText()).toBe('Name is required')

    // only a reset clears the submission
    component.form.reset()
    await fixture.whenStable()
    expect(await (await field()).isInvalid()).toBe(false)
  })

  it('focuses nothing when the group is invalid but no registered field is', async () => {
    // The group is invalid because of a nested control that has no ocxFormField, while the only registered
    // field (name) passes its sync validators and is pending: a pending or unregistered invalid state
    // alone must not move the focus.
    const never = new Observable<null>(() => undefined)
    component.form.addControl('hidden', new FormControl('', Validators.required))
    component.form.controls.name.setValue('Jane')
    component.form.controls.name.clearValidators()
    component.form.controls.name.addAsyncValidators(() => never)
    component.form.controls.name.updateValueAndValidity()
    await fixture.whenStable()
    expect(component.form.controls.name.status).toBe('PENDING')
    expect(component.form.valid).toBe(false)

    const directive = fixture.debugElement.query(By.directive(OcxFormDirective)).injector.get(OcxFormDirective)
    expect(directive.validate()).toBe(false)
    fixture.detectChanges()
    await fixture.whenStable()

    const field = await loader.getHarness(OcxFormFieldHarness.with({ id: 'name' }))
    expect(await field.isFocused()).toBe(false)
  })
})

describe('form field error parameters', () => {
  let fixture: ComponentFixture<ControlFormComponent>

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ControlFormComponent],
      providers: [provideTranslateTestingService({})],
    }).compileComponents()
    fixture = TestBed.createComponent(ControlFormComponent)
    fixture.detectChanges()
  })

  it('does not pass a string error value to the translation as parameters', () => {
    fixture.componentInstance.messages = { server: 'MY.SERVER_ERROR' }
    const control = fixture.componentInstance.form.controls.name
    control.markAsTouched()
    control.setErrors({ server: 'Name already exists' })
    // The translate pipe parses a string parameters argument as JSON and throws on anything but an object
    expect(() => fixture.detectChanges()).not.toThrow()
    const error = fixture.debugElement.queryAll(By.directive(FormFieldErrorComponent))[0]
      .componentInstance as FormFieldErrorComponent
    expect(error.message()).toEqual({ key: 'MY.SERVER_ERROR', params: undefined })
  })
})
