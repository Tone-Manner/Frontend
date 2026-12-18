# text-refiner-ui

Text Refiner 프론트엔드 (React 19 + Vite + TypeScript + Tailwind CSS v4 + motion + lucide-react + axios).

## 실행

백엔드(gateway `http://localhost:8080`)가 떠 있어야 한다. 구동 순서와 환경변수는 백엔드 문서를 본다.

```
npm install
npm run dev      # http://localhost:5173 (gateway CORS가 5173, 3000만 허용)
npm run build    # 타입 검사 + 빌드
npm run lint
```

gateway 주소는 `VITE_API_URL`로 바꾼다(`.env.example` 참고, 기본값 `http://localhost:8080`).

## 구조

- `src/api/` — axios 클라이언트(토큰 주입, 401 시 재발급을 하나로 묶어 재시도), 엔드포인트, 타입
- `src/constants.ts` — 입력 제한. 서버(chat-service, ai-service)와 같아야 한다
- `src/hooks/` — 로그인 상태, 테마
- `src/components/` — 로그인, 사이드바, 대화 화면, 추천 문장 카드 등
