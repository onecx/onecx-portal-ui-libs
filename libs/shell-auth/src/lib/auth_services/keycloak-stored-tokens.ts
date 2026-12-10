import type { createLogger } from '../utils/logger.utils'

export const KC_REFRESH_TOKEN_LS = 'onecx_kc_refreshToken'
export const KC_ID_TOKEN_LS = 'onecx_kc_idToken'
export const KC_TOKEN_LS = 'onecx_kc_token'

export function clearKCStateFromLocalstorage(): void {
  localStorage.removeItem(KC_ID_TOKEN_LS)
  localStorage.removeItem(KC_TOKEN_LS)
  localStorage.removeItem(KC_REFRESH_TOKEN_LS)
}

export function getStoredTokens(logger: ReturnType<typeof createLogger>) {
  const tokens = {
    token: localStorage.getItem(KC_TOKEN_LS),
    idToken: localStorage.getItem(KC_ID_TOKEN_LS),
    refreshToken: localStorage.getItem(KC_REFRESH_TOKEN_LS),
  }
  if (tokens.token && tokens.refreshToken) {
    const parsedToken: { exp: number } = JSON.parse(atob(tokens.refreshToken.split('.')[1]))
    if (parsedToken.exp * 1000 < new Date().getTime()) {
      logger.info(
        `[KC init] 1 Stored refresh token expired at ${new Date(parsedToken.exp * 1000).toISOString()}, clearing stored tokens`
      )
      clearKCStateFromLocalstorage()
      return { token: null, idToken: null, refreshToken: null }
    }
    logger.info(
      `[KC init] 1 Stored refresh token valid until ${new Date(parsedToken.exp * 1000).toISOString()}, will attempt to reuse`
    )
  } else {
    logger.info('[KC init] 1 No stored tokens found, will require fresh login')
  }
  return tokens
}
