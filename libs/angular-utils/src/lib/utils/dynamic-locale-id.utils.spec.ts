import { LOCALE_ID } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { UserService } from '@onecx/angular-integration-interface'
import { provideUserServiceMock, UserServiceMock } from '@onecx/angular-integration-interface/mocks'
import { DynamicLocaleId } from './dynamic-locale-id.utils'

describe('DynamicLocaleId', () => {
  let localeId: string
  let userService: UserServiceMock

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideUserServiceMock(), { provide: LOCALE_ID, useClass: DynamicLocaleId, deps: [UserService] }],
    })
    userService = TestBed.inject(UserServiceMock)
    localeId = TestBed.inject(LOCALE_ID)
  })

  it('given language fr, when the value is read, then it is fr', () => {
    userService.lang$.next('fr')

    expect(localeId.valueOf()).toBe('fr')
  })

  it('given language en, when the language changes to de, then the injected locale reads de', () => {
    userService.lang$.next('en')

    userService.lang$.next('de')

    expect(localeId.valueOf()).toBe('de')
  })

  it('given language es, when the length is read, then it is 2', () => {
    userService.lang$.next('es')

    expect(localeId).toHaveLength(2)
  })

  it('given language es, when the language changes to en-US, then the length is 5', () => {
    userService.lang$.next('es')

    userService.lang$.next('en-US')

    expect(localeId).toHaveLength(5)
  })

  it('given language en-US, when toLowerCase is called, then it returns en-us', () => {
    userService.lang$.next('en-US')

    expect(localeId.toLowerCase()).toBe('en-us')
  })

  it('given language en-US, when toUpperCase is called, then it returns EN-US', () => {
    userService.lang$.next('en-US')

    expect(localeId.toUpperCase()).toBe('EN-US')
  })

  it('given language en-US, when startsWith is called with en, then it returns true', () => {
    userService.lang$.next('en-US')

    expect(localeId.startsWith('en')).toBe(true)
  })

  it('given a used language, when the language changes, then toUpperCase follows it', () => {
    userService.lang$.next('en')
    localeId.toUpperCase()

    userService.lang$.next('fr')

    expect(localeId.toUpperCase()).toBe('FR')
  })

  it('given language de, when converted with String, then it returns de', () => {
    userService.lang$.next('de')

    expect(String(localeId)).toBe('de')
  })

  it('given language de, when used in a template literal, then it reads de', () => {
    userService.lang$.next('de')

    expect(`${localeId}`).toBe('de')
  })

  it('given an instance, when the constructor is read, then it is the DynamicLocaleId class', () => {
    expect(localeId.constructor).toBe(DynamicLocaleId)
  })
})
