import { ComponentRef, ElementRef, Injector, createEnvironmentInjector } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { Event as RouterEventType, NavigationStart, Router, provideRouter } from '@angular/router'
import { Subject } from 'rxjs'

import {
  provideAppStateServiceMock,
  provideShellCapabilityServiceMock,
} from '@onecx/angular-integration-interface/mocks'
import { provideTranslateTestingService } from '@onecx/angular-testing'
import { DialogService, DynamicDialog, DynamicDialogRef } from '@openng/optimus-ui/dynamicdialog'

import { PortalDialogService } from './portal-dialog.service'

const translations = { TITLE: 'title', MESSAGE: 'message', BUTTON: 'button' }

// Router.events is exposed as Observable but is a Subject at runtime, so it can be emitted to
// directly and its live-observer flag read without driving a real navigation.
function emitNavigationStart(router: Router): void {
  ;(router.events as Subject<RouterEventType>).next(new NavigationStart(1, '/current', '/next'))
}

function openDialog() {
  const dialogService = TestBed.inject(DialogService)
  const dialogRef = new DynamicDialogRef()
  const closeSpy = jest.spyOn(dialogRef, 'close')
  dialogService.dialogComponentRefMap.set(dialogRef, {} as ComponentRef<DynamicDialog>)
  jest.spyOn(dialogService, 'getInstance').mockReturnValue({
    el: new ElementRef(document.createElement('div')),
  } as unknown as DynamicDialog)
  return { dialogService, dialogRef, closeSpy }
}

function createService() {
  const injector = createEnvironmentInjector([PortalDialogService], TestBed.inject(Injector))
  return {
    service: injector.get(PortalDialogService),
    router: TestBed.inject(Router),
    destroy: () => injector.destroy(),
  }
}

describe('PortalDialogService navigation subscription lifetime', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        DialogService,
        provideShellCapabilityServiceMock(),
        provideAppStateServiceMock(),
        provideTranslateTestingService({ en: translations }),
      ],
    }).compileComponents()
  })

  afterEach(() => {
    jest.restoreAllMocks()
    document.getElementsByTagName('html')[0].innerHTML = ''
  })

  it('given a service in a child injector, when that injector is destroyed, then Router.events has no observers', () => {
    const { router, destroy } = createService()

    destroy()

    expect((router.events as Subject<RouterEventType>).observed).toBe(false)
  })

  it('given an open dialog, when a navigation starts, then the dialog is closed', () => {
    const { router } = createService()
    const { closeSpy } = openDialog()

    emitNavigationStart(router)

    expect(closeSpy).toHaveBeenCalledTimes(1)
  })

  it('given a destroyed service, when a navigation starts, then no dialog cleanup is attempted', () => {
    const { router, destroy } = createService()

    destroy()
    const { dialogService, closeSpy } = openDialog()
    emitNavigationStart(router)

    expect(closeSpy).not.toHaveBeenCalled()
    expect(dialogService.getInstance).not.toHaveBeenCalled()
  })
})
