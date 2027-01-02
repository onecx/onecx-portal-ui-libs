import { TestBed } from '@angular/core/testing'
import { Router } from '@angular/router'
import { Gatherer } from '@onecx/accelerator'
import { GuardResultRequest, GuardResultResponse, GuardsGatherer } from './guards-gatherer.service'
import { GuardsNavigationStateController } from './guards-navigation-controller.service'

vi.mock('@onecx/accelerator', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@onecx/accelerator')>()),
  Gatherer: vi.fn(function () {
    return { destroy: vi.fn() }
  }),
}))

type CheckRequest = (request: GuardResultRequest) => Promise<GuardResultResponse>

describe('GuardsGatherer with several pending requests', () => {
  let service: GuardsGatherer
  let requestCheck: CheckRequest

  beforeEach(() => {
    vi.clearAllMocks()
    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: { navigateByUrl: vi.fn() } },
        { provide: GuardsNavigationStateController, useValue: { createGuardCheckState: vi.fn() } },
      ],
    })
    service = TestBed.inject(GuardsGatherer)
    service.activate()
    requestCheck = vi.mocked(Gatherer<GuardResultRequest, GuardResultResponse>).mock.calls[0][2]
  })

  it('given two pending requests for one URL, when a verdict is reported, then both resolve with it', async () => {
    const first = requestCheck({ url: '/a' })
    const second = requestCheck({ url: '/a' })

    service.resolveRoute('/a', false)

    await expect(Promise.all([first, second])).resolves.toEqual([false, false])
  })

  it('given requests for two URLs, when each gets its verdict, then each resolves with its own', async () => {
    const first = requestCheck({ url: '/a' })
    const second = requestCheck({ url: '/b' })

    service.resolveRoute('/a', false)
    service.resolveRoute('/b', true)

    await expect(Promise.all([first, second])).resolves.toEqual([false, true])
  })

  it('given an answered URL, when it is requested again, then the new request gets the new verdict', async () => {
    const first = requestCheck({ url: '/a' })
    service.resolveRoute('/a', false)
    const second = requestCheck({ url: '/a' })

    service.resolveRoute('/a', true)

    await expect(Promise.all([first, second])).resolves.toEqual([false, true])
  })

  it('given no pending request for a URL, when a verdict is reported, then nothing is thrown', () => {
    expect(() => service.resolveRoute('/unknown', true)).not.toThrow()
  })
})
