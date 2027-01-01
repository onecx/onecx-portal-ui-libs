import { LOCALE_ID } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { UserService } from '@onecx/angular-integration-interface'
import { UserServiceMock, provideUserServiceMock } from '@onecx/angular-integration-interface/mocks'
import { LIB_VERSION } from '../../version'
import { MULTI_LANGUAGE_IDENTIFIER } from '../injection-tokens/multi-language-identifier'
import { TRANSLATION_PATH } from '../injection-tokens/translation-path'
import { provideTranslationPaths } from './translation-path.providers'

function setup(language: string): UserServiceMock {
  const userService = new UserServiceMock()
  userService.lang$.next(language)
  TestBed.configureTestingModule({
    providers: [provideUserServiceMock(), { provide: UserService, useValue: userService }, provideTranslationPaths()],
  })
  return userService
}

describe('provideTranslationPaths', () => {
  it('given the language de, when LOCALE_ID is injected, then it is de', () => {
    setup('de')

    expect(TestBed.inject(LOCALE_ID)).toBe('de')
  })

  it('given an injected LOCALE_ID, when the language changes, then LOCALE_ID keeps the first value', () => {
    const userService = setup('fr')
    const localeId = TestBed.inject(LOCALE_ID)

    userService.lang$.next('en')

    expect(localeId).toBe('fr')
    expect(TestBed.inject(LOCALE_ID)).toBe('fr')
  })

  it('given the providers, when translation paths are injected, then the library assets are listed', () => {
    setup('en')

    const paths = TestBed.inject(TRANSLATION_PATH)

    expect(paths).toContainEqual(expect.stringMatching(/onecx-angular-utils\/assets\/i18n\/$/))
  })

  it('given the providers, when language identifiers are injected, then the library is listed', () => {
    setup('en')

    const identifiers = TestBed.inject(MULTI_LANGUAGE_IDENTIFIER)

    expect(identifiers).toContainEqual({ name: '@onecx/angular-utils', version: LIB_VERSION, type: 'lib' })
  })
})
