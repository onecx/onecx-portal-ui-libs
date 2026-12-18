import { TestBed } from '@angular/core/testing'
import { TranslateModule, TranslateService } from '@ngx-translate/core'
import { firstValueFrom } from 'rxjs'
import { enumToDropdownOptions } from './enum-to-dropdown-options.utils'

enum Status {
  ACTIVE = 'ACTIVE',
  CLOSED = 'CLOSED',
}

describe('enumToDropdownOptions', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [TranslateModule.forRoot()] })
    const translateService = TestBed.inject(TranslateService)
    translateService.setTranslation('en', { STATUS_ACTIVE: 'Active', STATUS_CLOSED: 'Closed' }, true)
    translateService.use('en')
  })

  it('should map every enum value to a translated label', async () => {
    const options = await firstValueFrom(
      enumToDropdownOptions(TestBed.inject(TranslateService), Status, 'STATUS_')
    )

    expect(options).toEqual([
      { label: 'Active', value: Status.ACTIVE },
      { label: 'Closed', value: Status.CLOSED },
    ])
  })

  it('should keep the raw value for an untranslated key', async () => {
    const options = await firstValueFrom(enumToDropdownOptions(TestBed.inject(TranslateService), Status, 'NOPE_'))
    expect(options[0].value).toBe(Status.ACTIVE)
  })
})