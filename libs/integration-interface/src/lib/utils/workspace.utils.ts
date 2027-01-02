import { Endpoint } from '../topics/current-workspace/v1/endpoint.model'
import { Route } from '../topics/current-workspace/v1/route.model'
import type { Workspace } from '../topics/current-workspace/v1/workspace.model'
import { createLogger } from './logger.utils'

const logger = createLogger('WorkspaceUtils')

type EndpointParameters = Record<string, unknown>
type WarnHandler = (message: string) => void

const aliasStart = '[['
const aliasEnd = ']]'
const placeholderPattern = /\{([^}]*)(\}?)/g

/**
 * Joins base and path segments with a single slash.
 *
 * @param base - Base URL segment.
 * @param path - Path segment to append.
 * @returns Joined URL string.
 */
const joinWithSlash = (base: string, path: string): string => {
  let normalizedBase = base
  let normalizedPath = path

  if (!normalizedBase.endsWith('/')) {
    normalizedBase += '/'
  }
  if (normalizedPath.startsWith('/')) {
    normalizedPath = normalizedPath.slice(1)
  }
  return normalizedBase + normalizedPath
}

/**
 * Builds the base URL from the workspace, with warnings on missing values.
 *
 * @param workspace - Workspace definition.
 * @returns Base URL string or empty string if missing.
 */
const constructBaseUrlFromWorkspace = (workspace: Workspace, warn: WarnHandler): string => {
  if (workspace.baseUrl === undefined) {
    warn('There was no baseUrl for received workspace.')
    return ''
  }
  return workspace.baseUrl
}

/**
 * Finds a route entry for a product/app pair.
 *
 * @param routes - Available route definitions.
 * @param appId - Application identifier.
 * @param productName - Product name identifier.
 * @returns Matched route or undefined.
 */
const filterRouteFromList = (
  routes: Array<Route> | undefined,
  appId: string,
  productName: string,
  warn: WarnHandler
): Route | undefined => {
  if (!routes) {
    return undefined
  }

  const productRoutes = routes.filter((route) => route.appId === appId && route.productName === productName)

  if (productRoutes.length === 0) {
    return undefined
  }

  if (productRoutes.length > 1) {
    warn('There were more than one route. First route has been used.')
  }

  return productRoutes[0]
}

/**
 * Reads the endpoint name out of an alias path.
 *
 * @param path - Path containing an alias.
 * @returns Alias name or undefined if the alias is malformed.
 */
const parseAliasName = (path: string): string | undefined => {
  const startIdx = path.indexOf(aliasStart) + aliasStart.length
  const endIdx = path.lastIndexOf(aliasEnd)
  return endIdx > startIdx ? path.substring(startIdx, endIdx) : undefined
}

/**
 * Resolves endpoint aliases to the final endpoint definition.
 *
 * @param endpointName - Endpoint name or alias.
 * @param endpoints - Available endpoint definitions.
 * @returns Resolved endpoint, or undefined if it is missing or the aliases form a cycle.
 */
const dissolveEndpoint = (endpointName: string, endpoints: Array<Endpoint>): Endpoint | undefined => {
  let endpoint = endpoints.find((ep) => ep.name === endpointName)
  const visitedNames = new Set<string>()

  while (endpoint?.path?.includes(aliasStart)) {
    const aliasName = parseAliasName(endpoint.path)
    if (aliasName === undefined || visitedNames.has(aliasName)) {
      return undefined
    }
    visitedNames.add(aliasName)
    endpoint = endpoints.find((ep) => ep.name === aliasName)
  }

  return endpoint
}

/**
 * Normalizes parameter values into strings for URL interpolation.
 *
 * @param value - Parameter value to normalize.
 * @returns Normalized string value.
 */
const getStringFromUnknown = (value: unknown): string => {
  if (value === null || value === undefined) {
    return ''
  }
  if (typeof value === 'string') {
    return value
  }
  return String(value)
}

/**
 * Replaces path parameters with the provided endpoint parameter values.
 *
 * @param path - Endpoint path template.
 * @param endpointParameters - Parameters to inject.
 * @returns Path with parameters resolved, or empty string on failure.
 */
const fillParamsForPath = (path: string, endpointParameters: EndpointParameters, warn: WarnHandler): string => {
  const missingNames: string[] = []
  const filledPath = path.replace(placeholderPattern, (_match, paramName: string, closingBrace: string) => {
    const paramValue = closingBrace ? getStringFromUnknown(endpointParameters[paramName]) : ''
    if (!paramValue) {
      missingNames.push(paramName)
    }
    return paramValue
  })
  if (missingNames.length > 0) {
    warn(`Searched param "${missingNames[0]}" was not found in given param list `)
    return ''
  }
  return filledPath
}

/**
 * Constructs a URL path for a concrete endpoint, resolving aliases and params.
 *
 * @param route - Route definition.
 * @param endpointName - Endpoint name or alias.
 * @param endpointParameters - Endpoint parameters for interpolation.
 * @returns Endpoint URL path string.
 */
const constructEndpointUrl = (
  route: Route,
  endpointName: string,
  endpointParameters: EndpointParameters | undefined,
  warn: WarnHandler = logger.warn
): string => {
  if (!route.endpoints) {
    return ''
  }
  const finalEndpoint = dissolveEndpoint(endpointName, route.endpoints)
  if (!finalEndpoint?.path) {
    warn('No endpoint or endpoint.path could be found')
    return ''
  }

  const paramsFilled = fillParamsForPath(finalEndpoint.path, endpointParameters ?? {}, warn)
  if (paramsFilled === undefined) {
    warn('Params could not be filled correctly')
    return ''
  }

  return paramsFilled
}

/**
 * Constructs a full route URL for a workspace, app, and optional endpoint.
 *
 * @param workspace - Workspace definition.
 * @param appId - Application identifier.
 * @param productName - Product name identifier.
 * @param endpointName - Optional endpoint name.
 * @param endpointParameters - Optional endpoint parameters.
 * @returns Resolved route URL string.
 */
const constructRouteUrl = (
  workspace: Workspace,
  appId: string,
  productName: string,
  endpointName?: string,
  endpointParameters?: EndpointParameters,
  warn: WarnHandler = logger.warn
): string => {
  const route = filterRouteFromList(workspace.routes, appId, productName, warn)
  let url = constructBaseUrlFromWorkspace(workspace, warn)
  if (!route) {
    warn(`No route.baseUrl could be found for given appId "${appId}" and productName "${productName}"`)

    return url
  }

  if (route.baseUrl?.length) {
    url = route.baseUrl
  }
  if (endpointName == undefined) {
    return url
  }

  const endpointPath = constructEndpointUrl(route, endpointName, endpointParameters, warn)
  if (!endpointPath.length) {
    return url
  }
  url = joinWithSlash(url, endpointPath)
  return url
}

/**
 * Checks whether a route or endpoint URL exists for the given identifiers.
 *
 * @param workspace - Workspace definition.
 * @param productName - Product name identifier.
 * @param appId - Application identifier.
 * @param endpointName - Optional endpoint name to validate.
 * @returns True if the URL exists.
 */
const doesUrlExistForWorkspace = (
  workspace: Workspace,
  productName: string,
  appId: string,
  endpointName?: string,
  warn: WarnHandler = logger.warn
): boolean => {
  const checkEndpoint = endpointName !== undefined && endpointName.length > 0

  if (!workspace.routes) {
    return false
  }
  const route = filterRouteFromList(workspace.routes, appId, productName, warn)

  if (checkEndpoint) {
    if (!route?.endpoints?.length) {
      return false
    }

    const endpoint = route.endpoints.find((ep) => ep.name === endpointName)
    return !!endpoint?.path?.length
  }

  return !!route?.baseUrl?.length
}

export type { EndpointParameters }
export {
  constructBaseUrlFromWorkspace,
  constructEndpointUrl,
  constructRouteUrl,
  doesUrlExistForWorkspace,
  dissolveEndpoint,
  fillParamsForPath,
  filterRouteFromList,
  getStringFromUnknown,
}
