import { DynamicLocaleId } from './dynamic-locale-id.utils'
import { UserServiceMock, provideUserServiceMock } from '@onecx/angular-integration-interface/mocks'
import { TestBed } from '@angular/core/testing'
import { LOCALE_ID } from '@angular/core'
import { UserService } from '@onecx/angular-integration-interface'

describe('DynamicLocaleId', () => {
  let dynamicLocaleId: DynamicLocaleId
  let userServiceMock: UserServiceMock

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideUserServiceMock(),
        {
          provide: LOCALE_ID,
          useClass: DynamicLocaleId,
          deps: [UserService],
        },
      ],
    })

    userServiceMock = TestBed.inject(UserServiceMock)
    dynamicLocaleId = new DynamicLocaleId(userServiceMock as any)
  })

  it('should return the current language from userService.lang$', () => {
    userServiceMock.lang$.next('fr')
    expect(dynamicLocaleId.valueOf()).toBe('fr')
  })

  it('should return the correct length of the current language', () => {
    userServiceMock.lang$.next('es')
    expect(dynamicLocaleId).toHaveLength(2)
  })

  it('should proxy string methods to the current language', () => {
    userServiceMock.lang$.next('en-US')
    const dynamicLocaleId = TestBed.inject(LOCALE_ID)
    expect(dynamicLocaleId.toLowerCase()).toBe('en-us')
    expect(dynamicLocaleId.toUpperCase()).toBe('EN-US')
  })

  it('given an instance, when the constructor is read, then it is the DynamicLocaleId class', () => {
    expect(dynamicLocaleId.constructor).toBe(DynamicLocaleId)
  })

  it('given language en-US, when startsWith is called, then it delegates to the current language', () => {
    const localeId = TestBed.inject(LOCALE_ID)
    userServiceMock.lang$.next('en-US')
    expect(localeId.startsWith('en')).toBe(true)
  })

  it('given language en then fr, when toUpperCase is called, then it follows the current language', () => {
    const localeId = TestBed.inject(LOCALE_ID)
    userServiceMock.lang$.next('en')
    expect(localeId.toUpperCase()).toBe('EN')
    userServiceMock.lang$.next('fr')
    expect(localeId.toUpperCase()).toBe('FR')
  })
})
