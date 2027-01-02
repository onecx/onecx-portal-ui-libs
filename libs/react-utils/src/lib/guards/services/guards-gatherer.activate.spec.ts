import { Gatherer } from '@onecx/accelerator'
import { GuardsGatherer } from './guards-gatherer'

describe('GuardsGatherer activate', () => {
  let gatherer: GuardsGatherer

  beforeEach(() => {
    gatherer = new GuardsGatherer(vi.fn())
    vi.spyOn(Gatherer.prototype, 'destroy')
  })

  afterEach(() => {
    gatherer.deactivate()
    vi.restoreAllMocks()
  })

  it('given an inactive gatherer, when it is activated, then nothing is destroyed', () => {
    gatherer.activate()

    expect(Gatherer.prototype.destroy).not.toHaveBeenCalled()
  })

  it('given an active gatherer, when it is activated again, then the previous gatherer is destroyed', () => {
    gatherer.activate()

    gatherer.activate()

    expect(Gatherer.prototype.destroy).toHaveBeenCalledTimes(1)
  })

  it('given a gatherer activated twice, when it is deactivated, then the active gatherer is destroyed too', () => {
    gatherer.activate()
    gatherer.activate()

    gatherer.deactivate()

    expect(Gatherer.prototype.destroy).toHaveBeenCalledTimes(2)
  })
})
