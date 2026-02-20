# Google Play Store 출시 가이드

**앱 이름**: AI English Call
**패키지 ID**: `com.aienglish.call`
**최초 작성일**: 2026-02-13

---

## 현재 상태

| 항목 | 내용 |
|------|------|
| 현재 단계 | 비공개 테스트(Alpha) 진행 중 |
| 현재 버전 | versionCode 14, versionName 1.1.4 |
| 테스트 시작일 | 2026-02-13 |
| 테스터 수 | 20인 (Kmong Zardu 서비스) |
| 예상 출시일 | 2026-03-01 ~ 03-03 |

---

## 중요 일정

| 단계 | 기간 | 예상 완료일 |
|------|------|-------------|
| 비공개 테스트 | 14일 필수 | 2026-02-27 |
| 프로덕션 심사 | 최소 2일 | 2026-03-01 |
| **최종 출시** | - | **2026-03-01 ~ 03-03** |

> **주의**: Google 정책상 최초 출시는 최소 16일 소요, 추가 비용으로도 단축 불가

---

## 앱 링크

| 용도 | URL |
|------|-----|
| Play Store 앱 페이지 | https://play.google.com/store/apps/details?id=com.aienglish.call |
| 테스터 참여 링크 | https://play.google.com/apps/testing/com.aienglish.call |

---

## 비공개 테스트 중 업데이트 절차

### 단계별 절차

1. **코드 수정** - frontend/ 또는 backend/ 수정
2. **버전 증가** - `android/app/build.gradle`에서 `versionCode` +1 (필수!)
3. **빌드**
   ```bash
   # 프론트엔드 빌드
   cd frontend && npm run build && cd ..

   # Capacitor 동기화
   npx cap sync android

   # Android Studio에서 AAB 빌드
   npx cap open android
   # Build → Generate Signed Bundle/APK → Android App Bundle
   ```
4. **업로드** - Google Play Console → 비공개 테스트 → 새 버전 만들기
5. **게시** - AAB 업로드 → 게시 개요 → 승인

### AAB 파일 위치
```
android/app/release/app-release.aab
```

### 업데이트 규칙

| 해야 할 것 | 하면 안 되는 것 |
|-----------|----------------|
| 비공개 테스트(Alpha) 트랙에만 업로드 | 프로덕션/공개 테스트에 업로드 |
| versionCode 반드시 +1 | 동일 versionCode로 업로드 |
| 동일한 패키지 ID 유지 | 패키지 ID 변경 |
| 동일한 키스토어로 서명 | 다른 키로 서명 |

### 자주 묻는 질문

| 질문 | 답변 |
|------|------|
| 업데이트하면 14일 리셋? | ❌ 아니요, 유지됩니다 |
| 테스터 초기화? | ❌ 아니요, 유지됩니다 |
| 하루에 여러 번 업데이트 가능? | ✅ 네, 제한 없음 |
| 테스터가 직접 업데이트? | Zardu가 매일 실행 시 자동 확인 & 적용 |
| 업데이트하면 심사에 유리? | ✅ 네, 1회 이상 업데이트 시 통과율 상승 |

---

## 비공개 테스트 심사 통과 조건

| 순위 | 항목 | 설명 | 중요도 |
|------|------|------|--------|
| 1 | 설치 대수 | 12대 이상 유지 | ⭐⭐⭐⭐⭐ |
| 2 | 매일 실행 | 테스터가 앱을 매일 실행 | ⭐⭐⭐⭐⭐ |
| 3 | 심사 설문 | 프로덕션 신청 시 작성 | ⭐⭐⭐⭐ |
| 4 | 업데이트 | 1회 이상 하면 통과율 상승 | ⭐⭐⭐ |
| 5 | 리뷰 | 영향 거의 없음 | ⭐ |

---

## 14일 후 프로덕션 출시 절차

1. 14일 후 "프로덕션 신청" 버튼 활성화 확인
2. 프로덕션 심사 신청 (설문 작성 필수)
3. 심사 통과 (약 2일)
4. 프로덕션 트랙에 앱 등록 → 최종 출시

---

## 모니터링 체크리스트

- [ ] 설치 카운팅 동기화 확인 (1~3일 지연 가능)
- [ ] 2~3일마다 시계열 그래프에서 설치 대수 12대 이상 유지 확인
- [ ] 12대 미만 시 즉시 Zardu에 연락
- [ ] Capacitor 하이브리드 앱 특성상 실행 집계 주의 관찰

---

## 출시 전 대안 서비스 방법

### 1. 웹 버전 우선 출시
- 웹/앱 하이브리드 구조라 웹으로 먼저 서비스 가능
- URL: https://d3pw62uy753kuv.cloudfront.net

### 2. 테스터 링크 배포
- 사용자 이메일 등록 후 비공개 테스트 링크로 Android 앱 사전 설치 가능
- 링크: https://play.google.com/apps/testing/com.aienglish.call

### 3. iOS TestFlight (추후)
- iOS 앱 빌드 후 TestFlight으로 사전 배포 가능

---

## 버전 히스토리

| versionCode | versionName | 날짜 | 변경 내용 |
|-------------|-------------|------|----------|
| 12 | 1.1.2 | 2026-02-12 | 최초 업로드 (거부됨 - 중복 코드) |
| 13 | 1.1.3 | 2026-02-12 | 재업로드 |
| 14 | 1.1.4 | 2026-02-13 | OAuth 딥링크, 프로젝트 구조 개선 |

---

## 최초 출시 vs 이후 업데이트

| 구분 | 소요 기간 |
|------|----------|
| **최초 출시** | 14일 테스트 + 심사 2일 = 약 16~20일 |
| **이후 업데이트** | 심사만 (몇 시간~2일) |

> 한 번만 이 과정을 통과하면 이후로는 훨씬 수월합니다!

---

## 참고 링크

- [Google Play Console](https://play.google.com/console)
- [Kmong Zardu 서비스](https://kmong.com/gig/638898)
- [Android 앱 서명 가이드](https://developer.android.com/studio/publish/app-signing)

---

## 키스토어 정보

> ⚠️ **중요**: 키스토어 파일과 비밀번호는 절대 분실하면 안 됩니다!

| 항목 | 파일/위치 |
|------|----------|
| Keystore 파일 | `android/app/release-key.jks` (gitignore됨) |
| Keystore 설정 | `android/app/keystore.properties` (gitignore됨) |

키스토어가 없으면 앱 업데이트가 불가능합니다. 반드시 백업해두세요!
