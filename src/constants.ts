// 서버(chat-service/ai-service) 입력 제한과 같아야 한다. 한쪽만 바꾸면 방은 만들어지는데 전송이 실패한다.
export const RELATION_MAX = 30
export const RELATION_PATTERN = /^[\p{L}\p{M}\p{N} .,()·/&'_~-]+$/u
export const CONTENT_MIN = 2
export const CONTENT_MAX = 1000

// 무료 요금제 채팅방 한도(user-service ChatRoomQuotaService.FREE_CHAT_ROOM_LIMIT)
export const FREE_ROOM_LIMIT = 4

export const RELATION_PRESETS = ['직장 상사', '친한 친구', '교수님', '연인', '고객', '동료', '부모님']

// AI가 5문장을 이 순서의 톤으로 돌려주도록 프롬프트에 지시돼 있다(ai-service AiTextService)
export const TONES = ['정중함', '친근함', '간결함', '조심스러움', '위트']

export function validateRelation(value: string): string | null {
  const v = value.trim()
  if (!v) return '대상을 입력하거나 선택해 주세요.'
  if (v.length > RELATION_MAX) return `대상은 ${RELATION_MAX}자 이하로 입력해 주세요.`
  if (!RELATION_PATTERN.test(v)) return "글자, 숫자, 공백과 . , ( ) · / & ' _ ~ - 만 쓸 수 있어요."
  return null
}
