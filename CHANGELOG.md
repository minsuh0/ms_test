# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.6] - 2026-02-14

### Added
- **Onboarding flow** - 3-slide welcome screen for first-time users
  - Slide 1: "AI 튜터가 직접 전화해요" with phone icon
  - Slide 2: "실시간 피드백" with feedback icon
  - Slide 3: "지금 바로 시작하세요" with play icon
  - Skip button, dot indicators, dark mode support
- **Android notification icons** - Vector drawable icons for status bar
  - ic_stat_notification.xml (status bar icon)
  - ic_notification_small.xml (small notification icon)

### Fixed
- **Logout not working** - Fixed signOut hanging on network errors
  - Clear tokens before server signout (non-blocking)
  - Added 3-second timeout to prevent infinite waiting
  - Always navigate to login page even on error

### Changed
- **Push notifications** - Removed all emojis for minimal design
  - notificationService.js, webPushService.js, firebase-messaging-sw.js
  - Google Calendar event titles also simplified

## [1.1.5] - 2026-02-14

### Changed
- **ReviewCall: Complete redesign** - Changed from real-time conversation to flashcard mode
  - Replaced emoji icons (📝, 🔄, 💬) with Lucide icons (FileText, RefreshCw)
  - Removed "Free Conversation" mode (unstable)
  - Added 3D card flip animation
  - Added "Know it" / "Don't know" buttons
  - Added completion screen with accuracy percentage
- Settings page: Simplified header (removed tabs, added back button)
- MorningQuiz: Changed audio button style (removed spinner, added pulse animation)
- CallPreview: Changed title from "나의 복습" to "나의 예습"
- Home: Renamed "맞춤설정" tab to "그룹"
- Profile button: Now navigates to Settings instead of showing dropdown menu

### Fixed
- Fixed blank screen when navigating back from session detail pages (history tab reference)
- Fixed content overlap in CallPreview page (increased padding)

### Removed
- Removed free conversation mode from ReviewCall (unstable real-time AI)
- Removed profile dropdown menu (logout moved to Settings page)

## [1.1.4] - 2026-02-14

### Changed
- Call page: Removed non-functional practice button from paraphrase card
- Result page: Simplified UI by removing practice and schedule buttons
- Script page: Replaced emoji icons with styled text icons for better readability
- Schedule tab: Reordered components (DailyScheduleInput → LearningCalendar → GoogleCalendarSection)
- Google Calendar: Changed to read-only mode, removed automatic event recording

### Fixed
- Learning calendar now correctly records and displays call sessions

### Added
- Capacitor Android build configuration
- Release signing setup for Play Store

## [1.1.3] - 2026-02-13

### Added
- Claude 4.5 Opus Direct API integration
- Dual AI provider support (AWS Bedrock + Anthropic Direct)

## [1.1.2] - 2026-02-06

### Added
- Custom voice cloning with Amazon Polly
- User memory system for personalized conversations
- Enhanced TTS with multiple voice options

## [1.1.1] - 2026-01-25

### Added
- Custom tutor creation
- Custom scenario builder
- Push notification support

## [1.1.0] - 2026-01-18

### Added
- Google Calendar integration
- Learning calendar with session tracking
- Daily schedule input
- Pet companion system

## [1.0.0] - 2026-01-10

### Added
- Initial release
- AI-powered English conversation practice
- Real-time speech-to-text and text-to-speech
- Conversation analysis and feedback
- Expression correction suggestions
- Multiple conversation scenarios
- User settings and preferences
