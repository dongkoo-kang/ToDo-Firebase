# Firebase 설정 가이드

## Firebase Realtime Database 보안 규칙 설정

Vercel에 배포한 후 데이터베이스에 접속하지 못하는 경우, Firebase Realtime Database의 보안 규칙을 확인하세요.

### 설정 방법

1. [Firebase Console](https://console.firebase.google.com/)에 접속
2. 프로젝트 선택: `dongkoo-todo-backend`
3. 왼쪽 메뉴에서 **Realtime Database** 클릭
4. 상단 탭에서 **Rules** 클릭
5. 다음 규칙을 입력:

```json
{
  "rules": {
    "todos": {
      ".read": true,
      ".write": true
    }
  }
}
```

6. **Publish** 버튼 클릭

### 주의사항

⚠️ 위 규칙은 모든 사용자가 읽기/쓰기를 할 수 있도록 설정되어 있습니다. 
프로덕션 환경에서는 인증을 추가하는 것을 권장합니다.

### 인증이 필요한 경우 (권장)

인증을 사용하려면 다음 규칙을 사용하세요:

```json
{
  "rules": {
    "todos": {
      ".read": "auth != null",
      ".write": "auth != null"
    }
  }
}
```

그리고 Firebase Authentication을 설정해야 합니다.

## Vercel 배포 확인사항

1. ✅ 파일명 대소문자 확인 (dataBase.js)
2. ✅ Firebase 보안 규칙 설정
3. ✅ 브라우저 콘솔에서 에러 확인

## 문제 해결

브라우저 개발자 도구(F12)의 콘솔에서 다음 에러를 확인하세요:

- `PERMISSION_DENIED`: 보안 규칙 문제
- `Failed to fetch`: 네트워크 또는 CORS 문제
- `Module not found`: 파일 경로 문제

