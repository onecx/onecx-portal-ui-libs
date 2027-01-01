import { TestBed } from '@angular/core/testing'
import { TranslateService } from '@ngx-translate/core'
import { FakeTopic } from '@onecx/accelerator'
import { provideTranslateTestingService } from '@onecx/angular-testing'
import { Message } from '@onecx/integration-interface'
import { of } from 'rxjs'
import { PortalMessageService } from './portal-message.service'

const translations = { saved: 'Saved {{name}}', reason: 'Because of {{cause}}' }

describe('PortalMessageService', () => {
  let service: PortalMessageService
  let published: Message[]

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideTranslateTestingService({ en: translations })] })
    TestBed.inject(TranslateService).use('en')
    service = TestBed.inject(PortalMessageService)
    service.message$ = FakeTopic.create<Message>()
    published = []
    service.message$.subscribe((message) => published.push(message))
  })

  it.each([
    ['success', 'success'],
    ['info', 'info'],
    ['error', 'error'],
    ['warning', 'warn'],
  ] as const)('given a summary key, when %s is called, then a "%s" message is published', (method, severity) => {
    service[method]({ summaryKey: 'saved', summaryParameters: { name: 'x' } })

    expect(published).toStrictEqual([
      {
        summaryKey: 'saved',
        summaryParameters: { name: 'x' },
        severity,
        summary: 'Saved x',
        detail: undefined,
      },
    ])
  })

  // Models a caller outside the typed contract: the key is gone when it is read again.
  it('given a summary key that vanishes, when success is called, then an empty key is translated', () => {
    vi.spyOn(TestBed.inject(TranslateService), 'get').mockImplementation((key) => of(`translated "${key}"`))
    let reads = 0
    const message = {
      get summaryKey() {
        return reads++ ? undefined : 'saved'
      },
    }

    service.success(message)

    expect(published.map(({ summary }) => summary)).toEqual(['translated ""'])
  })

  it('given a detail key, when success is called, then the translated detail is published without a summary', () => {
    service.success({ detailKey: 'reason', detailParameters: { cause: 'y' } })

    expect(published).toStrictEqual([
      {
        detailKey: 'reason',
        detailParameters: { cause: 'y' },
        severity: 'success',
        summary: undefined,
        detail: 'Because of y',
      },
    ])
  })
})
