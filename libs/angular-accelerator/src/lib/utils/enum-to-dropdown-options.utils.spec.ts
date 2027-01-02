import { TestBed } from '@angular/core/testing'
import { TranslateModule, TranslateService } from '@ngx-translate/core'
import { firstValueFrom } from 'rxjs'
import { enumToDropdownOptions } from './enum-to-dropdown-options.utils'

enum Letter {
  A = 'a',
  B = 'b',
}

describe('enumToDropdownOptions', () => {
  let translateService: TranslateService

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [TranslateModule.forRoot()] })
    translateService = TestBed.inject(TranslateService)
    translateService.setTranslation('en', { 'ENUM.a': 'Alpha', 'ENUM.b': 'Beta' })
    translateService.use('en')
  })

  it('given translated enum values, when options are requested, then each value has its translated label', async () => {
    const options = await firstValueFrom(enumToDropdownOptions(translateService, Letter, 'ENUM.'))

    expect(options).toStrictEqual([
      { label: 'Alpha', value: 'a' },
      { label: 'Beta', value: 'b' },
    ])
  })

  it('given an enum and a prefix, when options are requested, then the prefixed values are translated', async () => {
    const get = vi.spyOn(translateService, 'get')

    await firstValueFrom(enumToDropdownOptions(translateService, Letter, 'ENUM.'))

    expect(get).toHaveBeenCalledWith(['ENUM.a', 'ENUM.b'])
  })

  it('given no translation for a prefix, when options are requested, then the keys are the labels', async () => {
    const options = await firstValueFrom(enumToDropdownOptions(translateService, Letter, 'NOPE.'))

    expect(options).toStrictEqual([
      { label: 'NOPE.a', value: 'a' },
      { label: 'NOPE.b', value: 'b' },
    ])
  })
})
