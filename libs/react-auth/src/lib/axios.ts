import axios, { AxiosInstance, type InternalAxiosRequestConfig } from 'axios'
import { authServiceProxy, MISSING_PROXY_ERROR } from './auth-proxy-service'

/** URL path segment of static files, which are requested without auth headers. */
const ASSETS_PATH = '/assets/'

async function addAuthHeaders(config: InternalAxiosRequestConfig): Promise<InternalAxiosRequestConfig> {
  if (config.url?.includes(ASSETS_PATH)) {
    return config
  }

  try {
    await authServiceProxy.updateTokenIfNeeded()
  } catch (error) {
    if (!(error instanceof Error && error.message === MISSING_PROXY_ERROR)) throw error
  }

  // The map comes from the shell, another application: it may be missing at runtime.
  Object.entries(authServiceProxy.getHeaderValues() ?? {}).forEach(([key, value]) => {
    if (value) {
      config.headers.set(key, value)
    }
  })

  return config
}

/**
 * Axios instance extended with token metadata.
 */
export interface AuthenticatedAxiosInstance extends AxiosInstance {
  tokens: { [key: string]: boolean | string }
}
/**
 * Create an axios instance for client-side requests to the BFF.
 * @param baseURL - optional base URL for the axios instance.
 * @returns authenticated axios instance with interceptors.
 */
export const axiosFactory: (baseURL?: string) => AuthenticatedAxiosInstance = (baseURL) => {
  const aai: AuthenticatedAxiosInstance = Object.assign(axios.create({ baseURL }), {
    tokens: { sessionExpired: false },
  })

  aai.interceptors.request.use(addAuthHeaders)

  return aai
}
