import { NO_ERRORS_SCHEMA } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { Message, PortalMessageService } from '@onecx/angular-integration-interface'
import { MessageService } from '@openng/optimus-ui/api'
import { Subject } from 'rxjs'
import { StandaloneShellViewportComponent } from './standalone-shell-viewport.component'

const message: Message = { severity: 'info', summary: 'hello' }

describe('StandaloneShellViewportComponent', () => {
  let message$: Subject<Message>
  let messageService: { add: ReturnType<typeof vi.fn> }

  beforeEach(() => {
    message$ = new Subject<Message>()
    messageService = { add: vi.fn() }
    TestBed.configureTestingModule({
      declarations: [StandaloneShellViewportComponent],
      providers: [
        { provide: PortalMessageService, useValue: { message$ } },
        { provide: MessageService, useValue: messageService },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    })
  })

  it('given a living viewport, when a message is emitted, then it is shown', () => {
    TestBed.createComponent(StandaloneShellViewportComponent)

    message$.next(message)

    expect(messageService.add).toHaveBeenCalledWith(message)
  })

  it('given a destroyed viewport, when a message is emitted, then it is not shown', () => {
    TestBed.createComponent(StandaloneShellViewportComponent).destroy()

    message$.next(message)

    expect(messageService.add).not.toHaveBeenCalled()
  })
})
