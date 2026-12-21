import { Injectable, inject } from '@angular/core'
import { CONFIG_KEY, ConfigurationService } from '@onecx/angular-integration-interface'
import Keycloak, { KeycloakInitOptions, KeycloakServerConfig } from 'keycloak-js'
import { AuthService } from '../auth.service'
import { createLogger } from '../utils/logger.utils'
import { getRefreshTokenExp, isStoredRefreshTokenExpired, formatStoredRefreshTokenExpiry } from './refresh-token.utils'
import { registerKeycloakEvents } from './keycloak-events.utils'
import Semaphore from 'ts-semaphore'

const KC_REFRESH_TOKEN_LS = 'onecx_kc_refreshToken'
const KC_ID_TOKEN_LS = 'onecx_kc_idToken'
const KC_TOKEN_LS = 'onecx_kc_token'

@Injectable()
export class KeycloakAuthService implements AuthService {
  private readonly logger = createLogger('KeycloakAuthService')
  private configService = inject(ConfigurationService)
  private keycloak: Keycloak | undefined
  private readonly updateTokenSemaphore = new Semaphore(1)

  config?: Record<string, unknown>

  public async init(config?: Record<string, unknown>): Promise<boolean> {
    this.config = config
    const stored = this.readReusableStoredTokens()
    const kcConfig = await this.resolveKCConfig(config)

    const enableSilentSSOCheck =
      (await this.configService.getProperty(CONFIG_KEY.KEYCLOAK_ENABLE_SILENT_SSO)) === 'true'

    const timeSkew = await this.getConfigValueNumberOrUndefined(CONFIG_KEY.KEYCLOAK_TIME_SKEW)
    this.logger.info(`[KC init] Config: `, {
      timeSkew,
      silentSSO: enableSilentSSOCheck,
      hasStoredToken: !!stored.token,
      hasStoredRefreshToken: !!stored.refreshToken,
      kcConfig,
    })

    const keycloak = await this.createKeycloak(kcConfig)
    await this.setupEventListener(keycloak)

    return this.completeInit(keycloak, {
      onLoad: 'check-sso',
      checkLoginIframe: false,
      silentCheckSsoRedirectUri: enableSilentSSOCheck ? this.getSilentSSOUrl() : undefined,
      idToken: stored.idToken || undefined,
      refreshToken: stored.refreshToken || undefined,
      token: stored.token || undefined,
      timeSkew: timeSkew,
    })
  }

  /**
   * Returns the tokens of the previous session, or none when the stored refresh token is expired or
   * cannot be decoded. A refresh token that cannot be read is never worth a silent re-login, so the
   * whole stored session is dropped and keycloak is asked for a fresh login instead.
   */
  private readReusableStoredTokens(): { token: string | null; idToken: string | null; refreshToken: string | null } {
    let token = localStorage.getItem(KC_TOKEN_LS)
    let idToken = localStorage.getItem(KC_ID_TOKEN_LS)
    let refreshToken = localStorage.getItem(KC_REFRESH_TOKEN_LS)
    if (!token || !refreshToken) {
      this.logger.info('[KC init] 1 No stored tokens found, will require fresh login')
      return { token, idToken, refreshToken }
    }

    const refreshTokenExp = getRefreshTokenExp(refreshToken)
    if (!isStoredRefreshTokenExpired(refreshTokenExp, Date.now())) {
      this.logger.info(
        `[KC init] 1 Stored refresh token valid until ${formatStoredRefreshTokenExpiry(refreshTokenExp)}, will attempt to reuse`
      )
      return { token, idToken, refreshToken }
    }

    this.logger.info(
      `[KC init] 1 Stored refresh token expired or undecodable at ${formatStoredRefreshTokenExpiry(refreshTokenExp)}, clearing stored tokens`
    )
    token = null
    idToken = null
    refreshToken = null
    this.clearKCStateFromLocalstorage()
    return { token, idToken, refreshToken }
  }

  private async resolveKCConfig(config: Record<string, unknown> | undefined): Promise<KeycloakServerConfig | string> {
    const baseConfig = await this.getValidKCConfig()
    let kcConfig: KeycloakServerConfig | string = { ...baseConfig, ...config }
    if (!kcConfig.clientId || !kcConfig.realm || !kcConfig.url) {
      kcConfig = './assets/keycloak.json'
    }
    return kcConfig
  }

  private async createKeycloak(kcConfig: KeycloakServerConfig | string): Promise<Keycloak> {
    try {
      const { default: Keycloak } = await import('keycloak-js')
      this.keycloak = new Keycloak(kcConfig)
      return this.keycloak
    } catch (err) {
      const errorMessage =
        'Keycloak initialization failed! Could not load keycloak-js library which is required in the current environment.'
      this.logger.error(errorMessage, err)
      throw new Error(errorMessage)
    }
  }

  private async completeInit(keycloak: Keycloak, options: KeycloakInitOptions): Promise<boolean> {
    let authenticated
    try {
      authenticated = await keycloak.init(options)
    } catch (err) {
      this.logger.warn(`Keycloak err: ${err}, try force login`)
    }
    if (authenticated) {
      return true
    }
    try {
      await keycloak.login(this.config)
    } catch (err) {
      this.logger.error(`KC ERROR ${err} as json ${JSON.stringify(err)}`)
      throw err
    }
    return true
  }

  protected async getValidKCConfig(): Promise<KeycloakServerConfig> {
    const clientId = await this.configService.getProperty(CONFIG_KEY.KEYCLOAK_CLIENT_ID)
    if (!clientId) {
      throw new Error('Invalid KC config, missing clientId')
    }
    const realm = await this.configService.getProperty(CONFIG_KEY.KEYCLOAK_REALM)
    if (!realm) {
      throw new Error('Invalid KC config, missing realm')
    }
    const url = (await this.configService.getProperty(CONFIG_KEY.KEYCLOAK_URL)) ?? ''
    return {
      url,
      clientId,
      realm,
    }
  }

  private async setupEventListener(keycloak: Keycloak) {
    await registerKeycloakEvents(keycloak, {
      logger: this.logger,
      configService: this.configService,
      config: () => this.config,
      clearStoredTokens: () => this.clearKCStateFromLocalstorage(),
      persistTokens: () => this.updateLocalStorage(),
      refresh: (keycloak) => this.proactiveTokenRefresh(keycloak),
    })
  }

  /**
   * Refreshes the token after keycloak reported it expired. The refresh runs inside the same
   * semaphore that guards updateTokenIfNeeded(), so a proactive refresh and an on-demand one never
   * run in parallel.
   */
  private async proactiveTokenRefresh(keycloak: Keycloak): Promise<void> {
    await this.updateTokenSemaphore.use(async () => {
      this.logger.info('[KC event] 2.6           onTokenExpired - proactively calling updateToken()')
      try {
        await keycloak.updateToken()
      } catch (err) {
        this.logger.warn('[KC event] 2.6           onTokenExpired - updateToken() failed', { err })
      }
    })
  }

  private updateLocalStorage() {
    if (this.keycloak) {
      if (this.keycloak.token) {
        localStorage.setItem(KC_TOKEN_LS, this.keycloak.token)
      } else {
        localStorage.removeItem(KC_TOKEN_LS)
      }
      if (this.keycloak.idToken) {
        localStorage.setItem(KC_ID_TOKEN_LS, this.keycloak.idToken)
      } else {
        localStorage.removeItem(KC_ID_TOKEN_LS)
      }
      if (this.keycloak.refreshToken) {
        localStorage.setItem(KC_REFRESH_TOKEN_LS, this.keycloak.refreshToken)
      } else {
        localStorage.removeItem(KC_REFRESH_TOKEN_LS)
      }
    }
  }

  private clearKCStateFromLocalstorage() {
    localStorage.removeItem(KC_ID_TOKEN_LS)
    localStorage.removeItem(KC_TOKEN_LS)
    localStorage.removeItem(KC_REFRESH_TOKEN_LS)
  }

  private getSilentSSOUrl() {
    const base = document.getElementsByTagName('base')[0]?.href
    if (base === undefined) {
      return new URL('assets/silent-check-sso.html', document.baseURI).href
    }
    // A base without a trailing slash names a path whose last segment is replaced by URL
    // resolution, so append the slash to keep the base's full path as the redirect prefix.
    const normalizedBase = base.endsWith('/') ? base : `${base}/`
    return new URL('assets/silent-check-sso.html', normalizedBase).href
  }

  getIdToken(): string | null {
    return this.keycloak?.idToken ?? null
  }
  getAccessToken(): string | null {
    return this.keycloak?.token ?? null
  }

  logout(): void {
    this.keycloak?.logout()
  }

  async updateTokenIfNeeded(): Promise<boolean> {
    return this.updateTokenSemaphore.use(async () => {
      if (!this.keycloak?.authenticated) {
        this.logger.warn('[KC updateTokenIfNeeded] not authenticated, redirecting to login')
        return this.keycloak?.login(this.config).then(() => false) ?? Promise.reject('Keycloak not initialized!')
      }

      const minValidity = await this.getConfigValueNumberOrUndefined(CONFIG_KEY.KEYCLOAK_UPDATE_TOKEN_MIN_VALIDITY)
      const expiry = this.keycloak.tokenParsed?.exp
      this.logger.info(`[KC updateTokenIfNeeded] 4 minValidity`, {
        minValidity,
        expiry: expiry ? new Date(expiry * 1000).toISOString() : 'unknown',
      })

      const refreshed = await this.keycloak.updateToken(minValidity)
      this.logger.info(`[KC updateTokenIfNeeded] 4 tokenRefreshed`, { refreshed })
      return refreshed
    })
  }

  getAuthProviderName(): string {
    return 'keycloak-auth'
  }

  hasRole(_role: string): boolean {
    return false
  }

  getUserRoles(): string[] {
    return []
  }

  getHeaderValues(): Record<string, string> {
    const headerValues: Record<string, string> = { 'apm-principal-token': this.getIdToken() ?? '' }
    const accessToken = this.getAccessToken()
    if (accessToken) {
      headerValues['Authorization'] = `Bearer ${accessToken}`
    }
    return headerValues
  }

  async getConfigValueNumberOrUndefined(configKey: CONFIG_KEY): Promise<number | undefined> {
    const value = await this.configService.getProperty(configKey)
    if (value === undefined) return undefined

    const parsed = Number.parseInt(value, 10)
    if (Number.isNaN(parsed)) return undefined
    return parsed
  }
}
