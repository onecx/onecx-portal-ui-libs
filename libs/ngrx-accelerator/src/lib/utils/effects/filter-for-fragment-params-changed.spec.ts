import { firstValueFrom, of } from 'rxjs'
import { RoutesRecognized } from '@angular/router'
import { z } from 'zod'
import { filterOutFragmentParamsHaveNotChanged } from './filter-for-fragment-params-changed'

const MOCK_ROUTER_NAVIGATED = 'MOCK_ROUTER_NAVIGATED'
const MOCK_ROUTE: any = {
  events: of(new RoutesRecognized(0, '/', '/', {} as any)),
  routerState: { snapshot: { root: { fragment: 'page?param1=1' } } },
}

const MOCK_ROUTE2: any = {
  events: of(new RoutesRecognized(0, '/', '/', {} as any)),
  routerState: { snapshot: { root: { fragment: 'page?param1=2' } } },
}

const MOCK_ACTION2: any = {
  type: MOCK_ROUTER_NAVIGATED,
  payload: { routerState: { root: { fragment: 'page?param1=2' } } },
}

const MOCK_EMPTY_ACTION: any = {
  type: MOCK_ROUTER_NAVIGATED,
  payload: { routerState: { root: { fragment: '' } } },
}

const MOCK_EMPTY_ROUTE: any = {
  events: of(new RoutesRecognized(0, '/', '/', {} as any)),
  routerState: { snapshot: { root: { fragment: '' } } },
}

const PARAM_SCHEMA = z.object({ param1: z.string().optional() })

describe('filterOutFragmentParamsHaveNotChanged with changed params', () => {
  it('should not filter when params changed', async () => {
    const results = await firstValueFrom(
      of(MOCK_ACTION2).pipe(filterOutFragmentParamsHaveNotChanged(MOCK_ROUTE, PARAM_SCHEMA))
    )

    expect(results).toEqual(MOCK_ACTION2)
  })

  it('should filter when params unchanged', async () => {
    const emitted: any[] = []

    await of(MOCK_ACTION2)
      .pipe(filterOutFragmentParamsHaveNotChanged(MOCK_ROUTE2, PARAM_SCHEMA))
      .forEach((a) => emitted.push(a))

    expect(emitted).toHaveLength(0)
  })

  it('should filter when validation fails', async () => {
    const schema = z.object({ param: z.number() })
    const emitted: any[] = []

    await of(MOCK_ACTION2)
      .pipe(filterOutFragmentParamsHaveNotChanged(MOCK_ROUTE, schema))
      .forEach((a) => emitted.push(a))

    expect(emitted).toHaveLength(0)
  })

  it('should filter when empty params', async () => {
    const schema = z.object({ param: z.number() })
    const emitted: any[] = []
    const action: any = {
      type: MOCK_ROUTER_NAVIGATED,
      payload: { routerState: { root: { fragment: 'page?' } } },
    }
    await of(action)
      .pipe(filterOutFragmentParamsHaveNotChanged(MOCK_ROUTE, schema))
      .forEach((a) => emitted.push(a))

    expect(emitted).toHaveLength(0)
  })
})

describe('filterOutFragmentParamsHaveNotChanged with empty params', () => {
  it('should not filter when both empty and allowEmptyFragmentParamsList is true', async () => {
    const schema = z.object({})
    const emitted: any[] = []

    await of(MOCK_EMPTY_ACTION)
      .pipe(filterOutFragmentParamsHaveNotChanged(MOCK_EMPTY_ROUTE, schema, true))
      .forEach((a) => emitted.push(a))

    expect(emitted).toHaveLength(1)
  })

  it('should filter when both empty and allowEmptyFragmentParamsList is false', async () => {
    const schema = z.object({})
    const emitted: any[] = []

    await of(MOCK_EMPTY_ACTION)
      .pipe(filterOutFragmentParamsHaveNotChanged(MOCK_EMPTY_ROUTE, schema, false))
      .forEach((a) => emitted.push(a))

    expect(emitted).toHaveLength(0)
  })
})

describe('filterOutFragmentParamsHaveNotChanged with repeated keys', () => {
  it('should not filter when a repeated key gained a value', async () => {
    const schema = z.object({ param1: z.union([z.string(), z.array(z.string())]).optional() })
    const route: any = {
      events: of(new RoutesRecognized(0, '/', '/', {} as any)),
      routerState: { snapshot: { root: { fragment: 'page?param1=2' } } },
    }
    const action: any = {
      type: MOCK_ROUTER_NAVIGATED,
      payload: { routerState: { root: { fragment: 'page?param1=1&param1=2' } } },
    }
    const emitted: any[] = []

    await of(action)
      .pipe(filterOutFragmentParamsHaveNotChanged(route, schema))
      .forEach((a) => emitted.push(a))

    expect(emitted).toHaveLength(1)
  })

  it('should not filter when the value after a second "?" changed', async () => {
    const schema = z.object({ q: z.string().optional() })
    const route: any = {
      events: of(new RoutesRecognized(0, '/', '/', {} as any)),
      routerState: { snapshot: { root: { fragment: 'page?q=a?b' } } },
    }
    const action: any = {
      type: MOCK_ROUTER_NAVIGATED,
      payload: { routerState: { root: { fragment: 'page?q=a?c' } } },
    }
    const emitted: any[] = []

    await of(action)
      .pipe(filterOutFragmentParamsHaveNotChanged(route, schema))
      .forEach((a) => emitted.push(a))

    expect(emitted).toHaveLength(1)
  })

  it('should filter when a string-only schema meets a repeated key', async () => {
    const schema = z.object({ status: z.string() })
    const route: any = {
      events: of(new RoutesRecognized(0, '/', '/', {} as any)),
      routerState: { snapshot: { root: { fragment: 'page?status=A' } } },
    }
    const action: any = {
      type: MOCK_ROUTER_NAVIGATED,
      payload: { routerState: { root: { fragment: 'page?status=A&status=B' } } },
    }
    const emitted: any[] = []

    await of(action)
      .pipe(filterOutFragmentParamsHaveNotChanged(route, schema))
      .forEach((a) => emitted.push(a))

    expect(emitted).toHaveLength(0)
  })
})
