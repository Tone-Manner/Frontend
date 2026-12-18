import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { SESSION_EXPIRED_EVENT, tokens } from './tokens'

const baseURL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080'

// AI 호출은 서버에서 최대 약 40초 걸릴 수 있으므로 그보다 길게 잡는다
export const http = axios.create({ baseURL, timeout: 60_000 })

// 재발급 전용 인스턴스(인터셉터가 없어 재귀 호출이 생기지 않는다)
const bare = axios.create({ baseURL, timeout: 10_000 })

http.interceptors.request.use((config) => {
  const token = tokens.access()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// refresh 토큰은 재발급마다 교체되고 같은 토큰을 동시에 쓰면 하나는 401이므로, 재발급 요청은 하나로 묶는다
let refreshing: Promise<void> | null = null

function refreshTokens(): Promise<void> {
  if (!refreshing) {
    refreshing = (async () => {
      const refreshToken = tokens.refresh()
      if (!refreshToken) throw new Error('no refresh token')
      const { data } = await bare.post<{ accessToken: string; refreshToken: string }>('/api/v1/auth/refresh', {
        refreshToken,
      })
      tokens.set(data.accessToken, data.refreshToken)
    })().finally(() => {
      refreshing = null
    })
  }
  return refreshing
}

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean }

http.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined
    const isAuthApi = config?.url?.startsWith('/api/v1/auth/')
    if (error.response?.status === 401 && config && !config._retried && !isAuthApi) {
      config._retried = true
      try {
        await refreshTokens()
        return http(config)
      } catch (refreshError) {
        // refresh 토큰이 무효(401/403)이거나 없을 때만 세션 만료로 본다.
        // 네트워크 오류나 5xx는 일시적일 수 있으므로 토큰을 지우지 않고 원래 오류를 돌려준다
        const status = axios.isAxiosError(refreshError) ? refreshError.response?.status : undefined
        if (status === 401 || status === 403 || !tokens.refresh()) {
          tokens.clear()
          window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
        }
      }
    }
    return Promise.reject(error)
  },
)

/** 서버가 준 {status, message}의 message를 우선 사용하고, 없으면 상황에 맞는 문구를 돌려준다 */
export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = (error.response?.data as { message?: unknown } | undefined)?.message
    if (typeof message === 'string' && message) return message
    if (error.code === 'ECONNABORTED') return '응답이 너무 늦어지고 있어요. 잠시 후 다시 시도해 주세요.'
    if (!error.response) return '서버에 연결할 수 없어요. 네트워크를 확인해 주세요.'
  }
  return '알 수 없는 오류가 발생했어요. 잠시 후 다시 시도해 주세요.'
}

export function errorStatus(error: unknown): number | undefined {
  return axios.isAxiosError(error) ? error.response?.status : undefined
}
