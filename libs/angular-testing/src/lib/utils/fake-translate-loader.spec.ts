import { TestBed } from '@angular/core/testing'
import { TranslateService } from '@ngx-translate/core'
import { firstValueFrom } from 'rxjs'
import { FakeTranslateLoader, provideTranslateTestingService } from './fake-translate-loader'

describe('FakeTranslateLoader', () => {
  it('returns the translations of the requested language', async () => {
    const loader = new FakeTranslateLoader({ en: { HELLO: 'Hello' }, de: { HELLO: 'Hallo' } })

    await expect(firstValueFrom(loader.getTranslation('de'))).resolves.toEqual({ HELLO: 'Hallo' })
  })

  it('returns an empty object for an unknown or missing language', async () => {
    const loader = new FakeTranslateLoader({ en: { HELLO: 'Hello' } })

    await expect(firstValueFrom(loader.getTranslation('fr'))).resolves.toEqual({})
    await expect(firstValueFrom(new FakeTranslateLoader().getTranslation('en'))).resolves.toEqual({})
  })
})

describe('provideTranslateTestingService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideTranslateTestingService({ en: { HELLO: 'Hello' }, de: { HELLO: 'Hallo' } })],
    })
  })

  it('serves the provided translations through TranslateService', async () => {
    const translate = TestBed.inject(TranslateService)
    await firstValueFrom(translate.use('en'))

    await expect(firstValueFrom(translate.get('HELLO'))).resolves.toBe('Hello')

    await firstValueFrom(translate.use('de'))
    await expect(firstValueFrom(translate.get('HELLO'))).resolves.toBe('Hallo')
  })
})
