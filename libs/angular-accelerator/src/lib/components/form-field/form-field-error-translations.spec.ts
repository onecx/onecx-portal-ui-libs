import { ChangeDetectionStrategy, Component, inject } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms'
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed'
import { TranslateModule, TranslateService } from '@ngx-translate/core'
import { OcxFormFieldHarness } from '../../../../testing'
import { FormErrorSummaryComponent, FormErrorSummaryItem } from './form-error-summary.component'
import { FormFieldErrorComponent } from './form-field-error.component'
import { OcxFormFieldDirective } from './form-field.directive'
import { OcxFormDirective } from './form.directive'
import de from '../../../../assets/i18n/de.json'
import en from '../../../../assets/i18n/en.json'

/**
 * A reactive form with one required field and its error text. The specs here leave `messages` empty so that the
 * default translation of each validator is the one that is rendered.
 */
@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    ReactiveFormsModule,
    OcxFormDirective,
    OcxFormFieldDirective,
    FormFieldErrorComponent,
    FormErrorSummaryComponent,
  ],
  template: `
    <form [formGroup]="form" ocxForm>
      <ocx-form-error-summary [errors]="errors"></ocx-form-error-summary>
      <label for="name">Name</label>
      <input id="name" formControlName="name" ocxFormField #name="ocxFormField" />
      <ocx-form-field-error [field]="name" [messages]="messages"></ocx-form-field-error>
    </form>
  `,
})
class ControlFormComponent {
  form = inject(FormBuilder).group({ name: ['', Validators.required] })
  messages: Record<string, string> = {}
  errors: FormErrorSummaryItem[] = []
}

/**
 * Default key per validator, the value and validator that produce exactly that error, and the rendered message in
 * en / de. Every parameter the message uses comes from the Angular error object.
 */
const cases = [
  {
    validator: 'minlength',
    key: 'MINLENGTH',
    value: 'ab',
    run: (c: AbstractControl) => c.setValidators(Validators.minLength(3)),
    en: 'Enter at least 3 characters.',
    de: 'Geben Sie mindestens 3 Zeichen ein.',
  },
  {
    validator: 'maxlength',
    key: 'MAXLENGTH',
    value: 'abcdef',
    run: (c: AbstractControl) => c.setValidators(Validators.maxLength(3)),
    en: 'Enter at most 3 characters.',
    de: 'Geben Sie höchstens 3 Zeichen ein.',
  },
  {
    validator: 'min',
    key: 'MIN',
    value: 1,
    run: (c: AbstractControl) => c.setValidators(Validators.min(5)),
    en: 'The value must be at least 5.',
    de: 'Der Wert muss mindestens 5 betragen.',
  },
  {
    validator: 'max',
    key: 'MAX',
    value: 9,
    run: (c: AbstractControl) => c.setValidators(Validators.max(1)),
    en: 'The value must be at most 1.',
    de: 'Der Wert darf höchstens 1 betragen.',
  },
]
const defaultKeys = ['REQUIRED', 'EMAIL', 'MINLENGTH', 'MAXLENGTH', 'MIN', 'MAX', 'PATTERN', 'INVALID']
const placeholders = (text: string) => [...text.matchAll(/{{\s*(\w+)\s*}}/g)].map((m) => m[1]).sort()

describe('default form field error translations', () => {
  let fixture: ComponentFixture<ControlFormComponent>

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ControlFormComponent, TranslateModule.forRoot()],
    }).compileComponents()
    const translate = TestBed.inject(TranslateService)
    translate.setTranslation('en', en as never)
    translate.setTranslation('de', de as never)
    fixture = TestBed.createComponent(ControlFormComponent)
    fixture.detectChanges()
  })

  it('defines every default error key in both languages, with the same parameters', () => {
    for (const key of defaultKeys) {
      expect([en, de].map((c) => c.OCX_FORM_FIELD.ERROR[key])).toEqual([expect.any(String), expect.any(String)])
      expect(placeholders(de.OCX_FORM_FIELD.ERROR[key])).toEqual(placeholders(en.OCX_FORM_FIELD.ERROR[key]))
    }
    expect([en, de].map((c) => c.OCX_FORM_FIELD.SUMMARY.TITLE)).toEqual([expect.any(String), expect.any(String)])
  })

  it.each(cases)(
    'renders the $validator default message with the parameters of the Angular error',
    async ({ key, value, run, en: english, de: german }) => {
      const control = fixture.componentInstance.form.controls.name
      control.setValue(value as never)
      run(control)
      control.updateValueAndValidity()
      control.markAsTouched()
      fixture.detectChanges()
      expect(Object.keys(control.errors ?? {})).toEqual([key.toLowerCase()])

      const loader = TestbedHarnessEnvironment.loader(fixture)
      for (const [lang, text] of [
        ['en', english],
        ['de', german],
      ] as const) {
        TestBed.inject(TranslateService).use(lang)
        fixture.detectChanges()
        const field = await loader.getHarness(OcxFormFieldHarness.with({ id: 'name' }))
        expect(await field.getErrorText()).toBe(text)
      }
    }
  )
})
