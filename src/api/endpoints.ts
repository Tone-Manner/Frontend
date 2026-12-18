import { http } from './client'
import type { LoginResponse, Me, Message, Room, SendMessageResponse } from './types'

export const authApi = {
  signup: (email: string, password: string) => http.post('/api/v1/auth/signup', { email, password }),
  login: (email: string, password: string) =>
    http.post<LoginResponse>('/api/v1/auth/login', { email, password }).then((r) => r.data),
  logout: (refreshToken: string) => http.post('/api/v1/auth/logout', { refreshToken }),
}

export const userApi = {
  me: () => http.get<Me>('/api/v1/users/me').then((r) => r.data),
}

export const chatApi = {
  rooms: () => http.get<Room[]>('/api/v1/chats/rooms').then((r) => r.data),
  createRoom: (relation: string) => http.post<Room>('/api/v1/chats/rooms', { relation }).then((r) => r.data),
  deleteRoom: (roomId: number) => http.delete(`/api/v1/chats/rooms/${roomId}`),
  messages: (roomId: number) =>
    http.get<Message[]>(`/api/v1/chats/rooms/${roomId}/messages`).then((r) => r.data),
  send: (roomId: number, content: string) =>
    http.post<SendMessageResponse>(`/api/v1/chats/rooms/${roomId}/messages`, { content }).then((r) => r.data),
}
