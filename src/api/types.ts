export type UserStatus = 'FREE' | 'PRO'

export interface LoginResponse {
  accessToken: string
  refreshToken: string
  email: string
  role: string
}

export interface Me {
  email: string
  nickname: string | null
  status: UserStatus
  chatRoomCount: number
}

export interface Room {
  id: number
  title: string
  relation: string
  createdAt: string
}

export interface Message {
  id: number
  roomId: number
  role: 'USER' | 'AI'
  content: string
  /** AI 메시지의 추천 문장. 비어 있으면(사용자 메시지, 예전 AI 메시지) content를 표시한다 */
  suggestions: string[]
  createdAt: string
}

export interface SendMessageResponse {
  userMessage: Message
  aiMessage: Message
}
