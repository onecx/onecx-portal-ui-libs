import { ChangeDetectionStrategy, ChangeDetectorRef, Component, inject } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms'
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
