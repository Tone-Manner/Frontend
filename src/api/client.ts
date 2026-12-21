import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { SESSION_EXPIRED_EVENT, subjectOf, tokens } from './tokens'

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

// refresh 토큰은 재발급마다 교체되고 같은 토큰을 동시에 쓰면 하나는 401이다.
// 한 탭 안에서는 Promise 하나로, 여러 탭 사이에서는 Web Locks로 재발급을 한 번에 하나씩만 한다.
let refreshing: Promise<void> | null = null

function withTabLock(task: () => Promise<void>): Promise<void> {
  // Web Locks는 HTTPS/localhost에서만 있다. 없으면 탭 간 보호 없이 그대로 실행한다
  return navigator.locks ? navigator.locks.request('token-refresh', task) : task()
}

/** staleToken: 401을 받은 요청이 썼던 access 토큰 */
function refreshTokens(staleToken: string | null): Promise<void> {
  if (!refreshing) {
    refreshing = withTabLock(async () => {
      // 기다리는 동안 다른 탭이 이미 재발급했으면 그 토큰을 쓴다
      const current = tokens.access()
      if (current && current !== staleToken) return

      const refreshToken = tokens.refresh()
      if (!refreshToken) throw new Error('no refresh token')
      try {
        const { data } = await bare.post<{ accessToken: string; refreshToken: string }>('/api/v1/auth/refresh', {
          refreshToken,
        })
        // 요청 중에 로그아웃했거나 다시 로그인했으면 덮어쓰지 않는다
        if (tokens.refresh() === refreshToken) tokens.set(data.accessToken, data.refreshToken)
      } catch (error) {
        // refresh 토큰이 무효(401/403)일 때만 세션 만료로 본다. 네트워크 오류나 5xx는 일시적일 수 있다.
        // 그 사이에 토큰이 바뀌었으면(다른 곳에서 로그인) 새 토큰을 지우지 않는다
        const status = axios.isAxiosError(error) ? error.response?.status : undefined
        if ((status === 401 || status === 403) && tokens.refresh() === refreshToken) tokens.clear()
        throw error
      }
    }).finally(() => {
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
      const header = config.headers.Authorization
      const staleToken = typeof header === 'string' ? header.replace(/^Bearer /, '') : null
      try {
        await refreshTokens(staleToken)
      } catch (refreshError) {
        if (!tokens.refresh()) {
          window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
          return Promise.reject(error)
        }
        // 재발급이 일시적으로 실패하면(네트워크, 5xx) 원래의 401이 아니라 그 오류를 돌려줘 화면에서 재시도할 수 있게 한다
        return Promise.reject(axios.isAxiosError(refreshError) ? refreshError : error)
      }
      // 다른 탭에서 로그아웃했거나 다른 계정으로 바뀌었으면, 이 요청을 그 계정으로 다시 보내지 않는다
      if (subjectOf(tokens.access()) !== subjectOf(staleToken)) return Promise.reject(error)
      return http(config)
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
