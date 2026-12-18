import { of } from 'rxjs'
import { RoutesRecognized } from '@angular/router'
import { RouterNavigatedAction } from '@ngrx/router-store'
import { z } from 'zod'
import { filterOutQueryParamsHaveNotChanged } from './filter-for-query-params-changed'

const MOCK_ROUTER_NAVIGATED = 'MOCK_ROUTER_NAVIGATED'
const QUERY_PARAMS_SCHEMA = z.object({ param1: z.string().optional() })

/** An action whose route carries `queryParams`. */
function actionWith(queryParams: Record<string, any>): RouterNavigatedAction {
  return {
    type: MOCK_ROUTER_NAVIGATED,
    payload: { routerState: { root: { queryParams } } },
  } as any
}

/** A router whose current route carries `queryParams` as previous state. */
function routerWith(queryParams: Record<string, any>) {
  return {
    events: of(new RoutesRecognized(0, '/', '/', {} as any)),
    routerState: { snapshot: { root: { queryParams } } },
  } as any
}

/** Collects the actions that pass the operator. */
async function emitted(
  action: RouterNavigatedAction,
  router: ReturnType<typeof routerWith>,
  schema: z.ZodType,
  allowEmpty = false
) {
  const results: unknown[] = []
  await of(action)
    .pipe(filterOutQueryParamsHaveNotChanged(router, schema, allowEmpty))
    .forEach((a) => results.push(a))
  return results
}

/** Collects the actions that pass the operator without the `allowEmptyQueryParamsList` argument. */
async function emittedWithDefaultAllowEmpty(
  action: RouterNavigatedAction,
  router: ReturnType<typeof routerWith>,
  schema: z.ZodType
) {
  const results: unknown[] = []
  await of(action)
    .pipe(filterOutQueryParamsHaveNotChanged(router, schema))
    .forEach((a) => results.push(a))
  return results
}

describe('filterOutQueryParamsHaveNotChanged with changed params', () => {
  it('given different params, when an action arrives, then the action is emitted', async () => {
    const results = await emitted(actionWith({ param1: '2' }), routerWith({ param1: '1' }), QUERY_PARAMS_SCHEMA)

    expect(results).toHaveLength(1)
  })

  it('given equal params, when an action arrives, then the action is filtered', async () => {
    const results = await emitted(actionWith({ param1: '1' }), routerWith({ param1: '1' }), QUERY_PARAMS_SCHEMA)

    expect(results).toHaveLength(0)
  })

  it('given a schema that rejects the params, when an action arrives, then the action is filtered', async () => {
    const schema = z.object({ param1: z.number() })

    const results = await emitted(actionWith({ param1: '1' }), routerWith({ param1: '2' }), schema)

    expect(results).toHaveLength(0)
  })
})

describe('filterOutQueryParamsHaveNotChanged router events', () => {
  it('given an action that is not a RoutesRecognized event, when the action arrives, then the operator waits for a recognized route', async () => {
    const router = {
      events: of({ id: 0, url: '/navigation' }),
      routerState: { snapshot: { root: { queryParams: { param1: '1' } } } },
    } as any

    const results = await emitted(actionWith({ param1: '2' }), router, QUERY_PARAMS_SCHEMA)

    expect(results).toHaveLength(0)
  })

  it('given no routes recognized at all, when an action arrives, then the operator waits and nothing is emitted', async () => {
    const router = {
      events: of(),
      routerState: { snapshot: { root: { queryParams: { param1: '1' } } } },
    } as any

    const results = await emitted(actionWith({ param1: '2' }), router, QUERY_PARAMS_SCHEMA)

    expect(results).toHaveLength(0)
  })
})

describe('filterOutQueryParamsHaveNotChanged with incomplete actions', () => {
  it('given an action without a route state, when an action arrives, then the action is filtered', async () => {
    const incompleteAction = { type: MOCK_ROUTER_NAVIGATED, payload: {} } as any

    const results = await emitted(incompleteAction, routerWith({ param1: '1' }), QUERY_PARAMS_SCHEMA)

    expect(results).toHaveLength(0)
  })

  it('given an action without a payload, when an action arrives, then the action is filtered', async () => {
    const incompleteAction = { type: MOCK_ROUTER_NAVIGATED } as any

    const results = await emitted(incompleteAction, routerWith({ param1: '1' }), QUERY_PARAMS_SCHEMA)

    expect(results).toHaveLength(0)
  })

  it('given an action whose payload has no router state, when an action arrives, then the action is filtered', async () => {
    const incompleteAction = { type: MOCK_ROUTER_NAVIGATED, payload: { routerState: {} } } as any

    const results = await emitted(incompleteAction, routerWith({ param1: '1' }), QUERY_PARAMS_SCHEMA)

    expect(results).toHaveLength(0)
  })

  it('given an action whose route has no query params, when an action arrives, then the action is filtered', async () => {
    const incompleteAction = {
      type: MOCK_ROUTER_NAVIGATED,
      payload: { routerState: { root: {} } },
    } as any

    const results = await emitted(incompleteAction, routerWith({ param1: '1' }), QUERY_PARAMS_SCHEMA)

    expect(results).toHaveLength(0)
  })

  it('given an action whose route is null, when an action arrives, then the action is filtered', async () => {
    const incompleteAction = {
      type: MOCK_ROUTER_NAVIGATED,
      payload: { routerState: { root: null } },
    } as any

    const results = await emitted(incompleteAction, routerWith({ param1: '1' }), QUERY_PARAMS_SCHEMA)

    expect(results).toHaveLength(0)
  })
})

describe('filterOutQueryParamsHaveNotChanged with allowEmptyQueryParamsList', () => {
  it('given an action without query params and allowEmptyQueryParamsList, when the schema rejects an empty record, then the action is filtered', async () => {
    const schema = z.object({ param1: z.string() })

    const results = await emitted(actionWith({}), routerWith({}), schema, true)

    expect(results).toHaveLength(0)
  })

  it('given an action without a payload and allowEmptyQueryParamsList, when an action arrives, then the action is filtered', async () => {
    const incompleteAction = { type: MOCK_ROUTER_NAVIGATED } as any

    const results = await emitted(incompleteAction, routerWith({ param1: '1' }), QUERY_PARAMS_SCHEMA, true)

    expect(results).toHaveLength(0)
  })
})

describe('filterOutQueryParamsHaveNotChanged with empty params', () => {
  it('given no params and allowEmptyQueryParamsList, when an action arrives, then the action is filtered', async () => {
    const results = await emitted(actionWith({}), routerWith({}), QUERY_PARAMS_SCHEMA)

    expect(results).toHaveLength(0)
  })

  it('given no params and the default allowEmptyQueryParamsList, when an action arrives, then the action is filtered', async () => {
    const results = await emittedWithDefaultAllowEmpty(actionWith({}), routerWith({}), QUERY_PARAMS_SCHEMA)

    expect(results).toHaveLength(0)
  })

  it('given no params on both sides and allowEmptyQueryParamsList, when an action arrives, then the action is emitted', async () => {
    const schema = z.object({})

    const results = await emitted(actionWith({}), routerWith({}), schema, true)

    expect(results).toHaveLength(1)
  })

  it('given no params in the action and allowEmptyQueryParamsList, when the previous route has params, then the action is emitted', async () => {
    const results = await emitted(actionWith({}), routerWith({ param1: '1' }), QUERY_PARAMS_SCHEMA, true)

    expect(results).toHaveLength(1)
  })

  it('given params only on the previous route and allowEmptyQueryParamsList, when an action arrives, then the action is emitted', async () => {
    const results = await emitted(actionWith({ param1: '2' }), routerWith({ param1: '1' }), QUERY_PARAMS_SCHEMA, true)

    expect(results).toHaveLength(1)
  })

  it('given no params on the previous route and allowEmptyQueryParamsList, when an action arrives, then the action is emitted', async () => {
    const results = await emitted(actionWith({ param1: '1' }), routerWith({}), QUERY_PARAMS_SCHEMA, true)

    expect(results).toHaveLength(1)
  })

  it('given an action whose route has no queryParams record and allowEmptyQueryParamsList, when an action arrives, then the action is filtered', async () => {
    const actionWithoutRecord = {
      type: MOCK_ROUTER_NAVIGATED,
      payload: { routerState: { root: {} } },
    } as any

    const results = await emitted(actionWithoutRecord, routerWith({}), QUERY_PARAMS_SCHEMA, true)

    expect(results).toHaveLength(0)
  })
})
