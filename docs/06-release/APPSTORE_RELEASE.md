# App Store (iOS) 출시 가이드

**앱 이름**: AI English Call
**Bundle ID**: `com.aienglish.call`
**상태**: 준비 중

---

## 사전 요구사항

| 항목 | 상태 | 비고 |
|------|------|------|
| Apple Developer Program | ⬜ 필요 | 연 $99 (약 13만원) |
| Xcode | ⬜ 필요 | Mac 필수 |
| iOS 인증서 | ⬜ 필요 | Developer 계정에서 생성 |
| App Store Connect | ⬜ 필요 | 앱 정보 등록 |

---

## iOS 빌드 절차

### 1. Capacitor iOS 동기화
```bash
# 프론트엔드 빌드
cd frontend && npm run build && cd ..

# iOS 동기화
npx cap sync ios

# Xcode 열기
npx cap open ios
```

### 2. Xcode 설정

1. **Signing & Capabilities**
   - Team: Apple Developer 계정 선택
   - Bundle Identifier: `com.aienglish.call`
   - Provisioning Profile: 자동 또는 수동 설정

2. **Build Settings**
   - iOS Deployment Target: 14.0 이상 권장

3. **Info.plist 권한 설정**
   - Microphone Usage Description
   - Speech Recognition Usage Description

### 3. Archive & Upload
```
Product → Archive → Distribute App → App Store Connect
```

---

## TestFlight 베타 테스트

| 단계 | 설명 |
|------|------|
| 1. Archive | Xcode에서 앱 아카이브 |
| 2. Upload | App Store Connect에 업로드 |
| 3. TestFlight 심사 | 보통 24시간 이내 |
| 4. 테스터 초대 | 이메일로 초대 또는 공개 링크 |

### TestFlight vs Play Store 비공개 테스트

| 항목 | TestFlight | Play Store 비공개 테스트 |
|------|------------|-------------------------|
| 테스터 수 | 최대 10,000명 | 제한 없음 |
| 테스트 기간 | 90일 | 14일 필수 (최초 출시 시) |
| 심사 | 24시간 이내 | 즉시 가능 |
| 비용 | 없음 (개발자 계정 필요) | 없음 |

---

## App Store 심사 체크리스트

- [ ] 앱 아이콘 (1024x1024)
- [ ] 스크린샷 (6.7", 6.5", 5.5" 등)
- [ ] 앱 설명 (한국어/영어)
- [ ] 키워드
- [ ] 개인정보 처리방침 URL
- [ ] 지원 URL
- [ ] 앱 심사 정보 (테스트 계정 등)
- [ ] 콘텐츠 등급 설정

---

## OAuth 설정 (Google 로그인)

iOS에서 Google OAuth를 사용하려면:

1. **Google Cloud Console**에서 iOS 클라이언트 ID 생성
2. **URL Scheme** 추가 (Info.plist)
3. **Associated Domains** 설정 (필요시)

---

## 예상 일정

| 단계 | 소요 기간 |
|------|----------|
| Developer 계정 등록 | 1~2일 |
| 앱 빌드 & 설정 | 1일 |
| TestFlight 심사 | 24시간 |
| App Store 심사 | 1~3일 |
| **총 소요** | **약 1주일** |

---

## 참고

- iOS는 Play Store처럼 14일 대기 기간이 없음
- 첫 심사는 엄격할 수 있으나, 통과 후 업데이트는 빠름
- Apple Developer Program 가입 필요 (연 $99)
