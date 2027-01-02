import { ColorUtils } from './colorutils'

const identity = (point: number) => point

describe('ColorUtils.interpolateColors', () => {
  it('given a range walked from its start, when interpolating, then the points rise from colorStart', () => {
    const range = { colorStart: 0, colorEnd: 1, useEndAsStart: false }

    const colors = ColorUtils.interpolateColors(4, identity, range)

    expect(colors).toStrictEqual([0, 0.25, 0.5, 0.75])
  })

  it('given a range walked from its end, when interpolating, then the points fall from colorEnd', () => {
    const range = { colorStart: 0, colorEnd: 1, useEndAsStart: true }

    const colors = ColorUtils.interpolateColors(4, identity, range)

    expect(colors).toStrictEqual([1, 0.75, 0.5, 0.25])
  })

  it('given a range not starting at zero, when interpolating, then the points stay inside the range', () => {
    const range = { colorStart: 0.5, colorEnd: 1, useEndAsStart: false }

    const colors = ColorUtils.interpolateColors(2, identity, range)

    expect(colors).toStrictEqual([0.5, 0.75])
  })

  it('given a color scale, when interpolating, then each point is mapped through it', () => {
    const range = { colorStart: 0, colorEnd: 1, useEndAsStart: false }

    const colors = ColorUtils.interpolateColors(2, (point: number) => `shade-${point}`, range)

    expect(colors).toStrictEqual(['shade-0', 'shade-0.5'])
  })
})
