import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Phone, ChevronLeft, ChevronRight, Flame, Check, User, RotateCcw, FileText, TrendingUp, Sparkles, Calendar, Trash2, Globe, Clock, Pencil } from 'lucide-react'
import { LoadingSpinner, LearningCalendar, DailyScheduleInput, CustomTutorModal, GoogleCalendarSection, PreCallSheet, GroupTab, TutorSettingsSheet } from '../components'
import TodayProgress from '../components/TodayProgress'
import IncomingCallOverlay from '../components/IncomingCallOverlay'
import { getSessions, getPet, deleteSession } from '../utils/api'
import { preloadPersonalizedContent } from '../utils/previewContent'
import { formatDuration, getFromStorage, setToStorage } from '../utils/helpers'
import { haptic } from '../utils/capacitor'
import { useApiCall } from '../hooks'
import { useUserSettings } from '../context'
import { useAuth } from '../auth'
import { notificationService } from '../services/notificationService'
import { checkAutoSchedule, navigateToFeature, saveLastExecutionTime } from '../utils/featureScheduler'
import { isGoogleCalendarConnected, getTodayEvents, initGoogleCalendar, hasValidNonExpiredToken } from '../utils/googleCalendar'
import { STORAGE_KEYS } from '../constants'
import './Home.css'

function Home() {
  const navigate = useNavigate()
  const location = useLocation()
  // 탭 상태 로컬스토리지에서 복원
const [activeTab, setActiveTab] = useState(() => {
    const savedTab = sessionStorage.getItem('homeActiveTab')
    return location.state?.activeTab || savedTab || 'home'
  })
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [filterAnalysisOnly, setFilterAnalysisOnly] = useState(false)
  const [streak, setStreak] = useState(1)
  const [weeklyProgress, setWeeklyProgress] = useState({ completed: 0, goal: 5 })

  // 학습 사이클 상태
  const [showAutoPopup, setShowAutoPopup] = useState(false)
  const [autoPopupType, setAutoPopupType] = useState(null)
  const [showCustomTutorModal, setShowCustomTutorModal] = useState(false)
  const [showPreCallSheet, setShowPreCallSheet] = useState(false)
  const [showTutorSettingsSheet, setShowTutorSettingsSheet] = useState(false)
  const [customTutor, setCustomTutor] = useState(() => getFromStorage(STORAGE_KEYS.CUSTOM_TUTOR, null))

  // 펫 프로필 상태
  const [petData, setPetData] = useState(null)
  const [usePetAsProfile, setUsePetAsProfile] = useState(() => getFromStorage('usePetAsProfile', false))

  // 캘린더 날짜 선택 상태
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(null)
  const [selectedDateData, setSelectedDateData] = useState(null)

  // 이번주 날짜 선택 상태
  const [selectedWeeklyDate, setSelectedWeeklyDate] = useState(null)
  const [selectedWeeklySessions, setSelectedWeeklySessions] = useState([])

  // 구글 캘린더 일정 상태
  const [googleEvents, setGoogleEvents] = useState([])
  const [isGoogleConnected, setIsGoogleConnected] = useState(false)
  const [isLoadingGoogle, setIsLoadingGoogle] = useState(false)

  // 오늘의 영어 일정 상태
  const [todayEnglishEvents, setTodayEnglishEvents] = useState([])

  const { user } = useAuth()

  // 오늘의 영어 일정 로드
  useEffect(() => {
    const loadTodayEnglishEvents = () => {
      const today = new Date()
      const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
      const allEvents = getFromStorage(STORAGE_KEYS.DAILY_EVENTS, {})
      const todayEvents = allEvents[todayKey] || []
      const englishEvents = todayEvents.filter(e => e.isEnglish)
      setTodayEnglishEvents(englishEvents.sort((a, b) => a.time.localeCompare(b.time)))
    }

    loadTodayEnglishEvents()
    // 스토리지 변경 감지
    window.addEventListener('storage', loadTodayEnglishEvents)
    return () => window.removeEventListener('storage', loadTodayEnglishEvents)
  }, [])

  // 구글 캘린더 일정 로드 (팝업 없이)
  useEffect(() => {
    const loadGoogleEvents = async () => {
      try {
        await initGoogleCalendar()
        const connected = isGoogleCalendarConnected()
        setIsGoogleConnected(connected)

        // 토큰이 유효하고 만료되지 않은 경우에만 이벤트 로드 (팝업 방지)
        if (connected && hasValidNonExpiredToken()) {
          setIsLoadingGoogle(true)
          const events = await getTodayEvents()
          setGoogleEvents(events)
        } else if (connected) {
          // 연결은 되어있지만 토큰 만료 - 재연결 필요 상태
          console.log('[Home] Google Calendar token expired, needs reconnection')
          setGoogleEvents([])
        }
      } catch (err) {
        console.error('[Home] Google Calendar error:', err)
      } finally {
        setIsLoadingGoogle(false)
      }
    }

    if (activeTab === 'schedule') {
      loadGoogleEvents()
    }
  }, [activeTab])

  // 스트릭 로드
  useEffect(() => {
    const savedStreak = getFromStorage('learningStreak', { count: 1, lastDate: null })
    const today = new Date().toDateString()
    const yesterday = new Date(Date.now() - 86400000).toDateString()

    if (savedStreak.lastDate === today) {
      setStreak(savedStreak.count)
    } else if (savedStreak.lastDate === yesterday) {
      setStreak(savedStreak.count)
    } else if (savedStreak.lastDate) {
      setStreak(1)
    }
  }, [])

  // 예습 콘텐츠 사전 로드 (백그라운드)
  useEffect(() => {
    preloadPersonalizedContent().catch(err => {
      console.log('[Home] Preview preload skipped:', err.message)
    })
  }, [])

  // 펫 프로필 로드
  useEffect(() => {
    const loadPetData = async () => {
      // 설정 확인
      const usePet = getFromStorage('usePetAsProfile', false)
      setUsePetAsProfile(usePet)
      console.log('[Home] usePetAsProfile:', usePet)

      try {
        const response = await getPet()
        console.log('[Home] getPet response:', response)
        if (response.success && response.pet) {
          setPetData({
            image: response.pet.imageUrl,
            name: response.pet.name
          })
          console.log('[Home] Pet loaded from server:', response.pet.imageUrl)
        } else {
          const localPet = getFromStorage(STORAGE_KEYS.PET_CHARACTER, null)
          console.log('[Home] Using local pet:', localPet)
          if (localPet) setPetData(localPet)
        }
      } catch (err) {
        console.error('[Home] getPet error:', err)
        const localPet = getFromStorage(STORAGE_KEYS.PET_CHARACTER, null)
        if (localPet) setPetData(localPet)
      }
    }
    loadPetData()
  }, [])

  // 자동 스케줄 체크 (1분 간격)
  useEffect(() => {
    const checkSchedule = () => {
      const featureType = checkAutoSchedule()
      if (featureType && !showAutoPopup) {
        setAutoPopupType(featureType)
        setShowAutoPopup(true)
      }
    }

    // 초기 체크
    checkSchedule()

    // 1분 간격 체크
    const intervalId = setInterval(checkSchedule, 60000)

    return () => clearInterval(intervalId)
  }, [showAutoPopup])

  // 자동 팝업 수락
  const handleAutoPopupAccept = () => {
    setShowAutoPopup(false)
    if (autoPopupType) {
      saveLastExecutionTime(autoPopupType)
      navigateToFeature(navigate, autoPopupType)
    }
  }

  // 자동 팝업 닫기
  const handleAutoPopupDismiss = () => {
    setShowAutoPopup(false)
    if (autoPopupType) {
      saveLastExecutionTime(autoPopupType)
    }
  }

  // 커스텀 튜터 저장
  const handleCustomTutorSave = (data) => {
    setCustomTutor(data)
    // Context도 업데이트하여 메인 튜터 카드에 반영
    updateSettings({
      tutor: data.id,
      tutorId: data.id,
      tutorName: data.name,
      tutorImage: data.image,
      accent: data.accent,
      gender: data.gender,
      conversationStyle: data.conversationStyle || 'teacher',
      isCustomTutor: true,
    })
  }

  // 캘린더 날짜 선택 핸들러
  const handleCalendarDateSelect = (date, data) => {
    setSelectedCalendarDate(date)
    setSelectedDateData(data)
  }

  // 구글 캘린더 연결 상태 변경 핸들러
  const handleGoogleConnectionChange = async (connected) => {
    setIsGoogleConnected(connected)
    if (connected && hasValidNonExpiredToken()) {
      // 연결되고 토큰이 유효하면 일정 로드
      try {
        setIsLoadingGoogle(true)
        const events = await getTodayEvents()
        setGoogleEvents(events)
      } catch (err) {
        console.error('[Home] Failed to load google events:', err)
      } finally {
        setIsLoadingGoogle(false)
      }
    } else {
      setGoogleEvents([])
    }
  }

  // 선택된 날짜 포맷
  const formatSelectedDate = (date) => {
    if (!date) return ''
    const d = new Date(date)
    return `${d.getMonth() + 1}월 ${d.getDate()}일`
  }

  // Context에서 튜터 설정 가져오기
  const {
    settings,
    tutorName,
    tutorInitial,
    tutorImage,
    accentLabel,
    genderLabel,
    personalityTags,
    updateSettings
  } = useUserSettings()

  // API 호출 훅으로 세션 로드 관리
  const {
    data: sessionsData,
    loading: isLoadingSessions,
    execute: loadSessionsFromDB
  } = useApiCall(
    useCallback(async () => {
      console.log('[Home] Fetching sessions from DynamoDB...')
      const result = await getSessions(50)
      console.log('[Home] Loaded', result.sessions?.length || 0, 'sessions from DB')
      return result
    }, []),
    { initialData: { sessions: [] } }
  )

  const dbSessions = sessionsData?.sessions || []

  // 주간 진행률 계산 (DB 세션 기반)
  useEffect(() => {
    if (dbSessions.length > 0) {
      const now = new Date()
      const startOfWeek = new Date(now)
      startOfWeek.setDate(now.getDate() - now.getDay()) // 일요일
      startOfWeek.setHours(0, 0, 0, 0)

      const thisWeekSessions = dbSessions.filter(s => {
        const sessionDate = new Date(s.startedAt || s.timestamp)
        return sessionDate >= startOfWeek
      })

      setWeeklyProgress(prev => ({ ...prev, completed: thisWeekSessions.length }))
    }
  }, [dbSessions])

  // 네비게이션 상태로 탭 변경
  useEffect(() => {
    if (location.state?.activeTab) {
      setActiveTab(location.state.activeTab)
    }
  }, [location.state])

  // 초기 로드
  useEffect(() => {
    loadSessionsFromDB()
  }, [loadSessionsFromDB])

  // 전화 탭 활성화 시 세션 새로고침
  useEffect(() => {
    if (activeTab === 'call') {
      loadSessionsFromDB()
    }
  }, [activeTab, loadSessionsFromDB])

  // 월 변경
  const changeMonth = (delta) => {
    const newDate = new Date(currentMonth)
    newDate.setMonth(newDate.getMonth() + delta)
    setCurrentMonth(newDate)
  }

  // 개별 세션 삭제
  const handleDeleteSession = async (sessionId) => {
    if (!window.confirm('이 대화를 삭제할까요?')) return

    haptic.medium()
    try {
      await deleteSession(sessionId)
      loadSessionsFromDB() // 목록 새로고침
      haptic.success()
    } catch (err) {
      console.error('[Home] Delete session error:', err)
      alert('삭제에 실패했습니다.')
    }
  }

  // 전체 세션 삭제
  const handleDeleteAllSessions = async () => {
    if (!window.confirm(`${filteredDbSessions.length}개의 대화를 모두 삭제할까요?\n\n이 작업은 되돌릴 수 없습니다.`)) return

    haptic.medium()
    try {
      // 현재 필터된(이번 달) 세션들만 삭제
      for (const session of filteredDbSessions) {
        await deleteSession(session.sessionId)
      }
      loadSessionsFromDB()
      haptic.success()
    } catch (err) {
      console.error('[Home] Delete all sessions error:', err)
      alert('삭제에 실패했습니다.')
    }
  }

  // 완료한 전화 개수
  const completedCalls = dbSessions.length

  // DB 세션을 현재 월로 필터링
  const filteredDbSessions = dbSessions.filter(session => {
    const sessionDate = new Date(session.startedAt || session.timestamp)
    const sameMonth = sessionDate.getMonth() === currentMonth.getMonth() &&
                      sessionDate.getFullYear() === currentMonth.getFullYear()
    if (!sameMonth) return false
    if (filterAnalysisOnly) return (session.wordCount || 0) >= 150
    return true
  })

  // DB 세션 날짜 포맷팅 (KST 변환)
  const formatSessionDate = (timestamp) => {
    if (!timestamp) return ''
    const date = new Date(timestamp)
    // 한국 시간대로 명시적 변환
    const kstOptions = { timeZone: 'Asia/Seoul' }
    const year = date.toLocaleString('en-US', { ...kstOptions, year: 'numeric' })
    const month = String(date.toLocaleString('en-US', { ...kstOptions, month: 'numeric' })).padStart(2, '0')
    const day = String(date.toLocaleString('en-US', { ...kstOptions, day: 'numeric' })).padStart(2, '0')
    const dayNames = ['일', '월', '화', '수', '목', '금', '토']
    const dayIndex = new Date(date.toLocaleString('en-US', kstOptions)).getDay()
    const dayName = dayNames[dayIndex]
    const hours = parseInt(date.toLocaleString('en-US', { ...kstOptions, hour: 'numeric', hour12: false }))
    const minutes = String(date.toLocaleString('en-US', { ...kstOptions, minute: 'numeric' })).padStart(2, '0')
    const ampm = hours >= 12 ? '오후' : '오전'
    const hour12 = hours % 12 || 12
    return `${year}. ${month}. ${day}(${dayName}) ${ampm} ${String(hour12).padStart(2, '0')}:${minutes}`
  }

  const handleCall = () => {
    haptic.medium()
    // 전화 전 설정 시트 표시
    setShowPreCallSheet(true)
  }

  // 전화 시작 (PreCallSheet에서 호출)
  const handleStartCall = ({ duration, focusArea, customMessage }) => {
    setShowPreCallSheet(false)
    // customMessage는 1회성이므로 state로 전달
    const navState = customMessage ? { customMessage } : undefined
    // 예습 기능이 활성화되어 있으면 예습 페이지로 이동
    if (settings.precallPreviewEnabled) {
      navigate('/call-preview', { state: navState })
    } else {
      navigate('/call', { state: navState })
    }
  }

  // 네비게이션 핸들러 (햅틱 포함)
  const handleNavClick = (action) => {
    haptic.light()
    action()
  }

  // 탭 변경 핸들러 (햅틱 포함)
  const handleTabChange = (tab) => {
    haptic.selection()
    if (tab === 'settings') {
      navigate('/settings')
    }
    setActiveTab(tab)
    sessionStorage.setItem('homeActiveTab', tab)
  }

  return (
    <div className="ringle-home">
      {/* Header */}
      <header className="ringle-header">
        <h1>AI 전화</h1>
        <div className="header-icons">
          <button className="streak-badge" onClick={() => { haptic.light(); navigate('/stats') }}>
            <Flame size={18} color="#fff" fill="#fff" />
            <span className="streak-count">{streak}</span>
          </button>
          <button
            className="profile-btn"
            onClick={() => { haptic.light(); navigate('/settings') }}
          >
            {usePetAsProfile && petData?.image ? (
              <img src={petData.image} alt={petData.name || ''} className="profile-img" />
            ) : user?.attributes?.picture ? (
              <img src={user.attributes.picture} alt="" className="profile-img" />
            ) : (
              <User size={20} color="#666" />
            )}
          </button>
        </div>
      </header>

      {/* Tabs - 새 순서: 홈 / 전화 / 스케줄 / 맞춤설정 */}
      <div className="tabs">
        <button
          className={`tab ${activeTab === 'home' ? 'active' : ''}`}
          onClick={() => handleTabChange('home')}
        >
          홈
        </button>
        <button
          className={`tab ${activeTab === 'call' ? 'active' : ''}`}
          onClick={() => handleTabChange('call')}
        >
          전화
        </button>
        <button
          className={`tab ${activeTab === 'schedule' ? 'active' : ''}`}
          onClick={() => handleTabChange('schedule')}
        >
          스케줄
        </button>
        <button
          className={`tab ${activeTab === 'group' ? 'active' : ''}`}
          onClick={() => handleTabChange('group')}
        >
          그룹
        </button>
      </div>

      {/* Main Content */}
      <div className="main-content">
        {/* 홈 탭 - 새 디자인 */}
        {activeTab === 'home' && (
          <div className="home-tab-content">
            {/* 인사 메시지 */}
            <div className="greeting-section">
              <h2 className="greeting-text">
                {user?.attributes?.name || user?.email?.split('@')[0] || '회원'}님,<br />
                오늘도 화이팅 하세요~!
              </h2>
            </div>

            {/* 예습 박스 - 미니멀 */}
            <div className="home-section-card">
              <h3 className="home-section-title">오늘의 예습</h3>
              <div className="home-quiz-list">
                <div className="home-quiz-item" onClick={() => navigate('/call-preview', { state: { quizType: 'daily' } })}>
                  <div className="home-quiz-num">1</div>
                  <span className="home-quiz-text">일상 회화 표현</span>
                  <ChevronRight size={16} color="#ccc" />
                </div>
                <div className="home-quiz-item" onClick={() => navigate('/call-preview', { state: { quizType: 'business' } })}>
                  <div className="home-quiz-num">2</div>
                  <span className="home-quiz-text">비즈니스 영어</span>
                  <ChevronRight size={16} color="#ccc" />
                </div>
              </div>
            </div>

            {/* 오늘의 학습 진행률 */}
            <div className="home-section-card">
              <h3 className="home-section-title">오늘의 학습</h3>
              <TodayProgress />
            </div>

            {/* 1주일치 학습 카드 */}
            <div className="home-section-card">
              <h3 className="home-section-title">이번 주</h3>
              <div className="weekly-cards">
                {(() => {
                  const today = new Date()
                  const days = ['일', '월', '화', '수', '목', '금', '토']
                  const cards = []

                  for (let i = 6; i >= 0; i--) {
                    const date = new Date(today)
                    date.setDate(today.getDate() - i)
                    const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

                    // 해당 날짜 세션 필터링
                    const daySessions = dbSessions.filter(s => {
                      const sessionDate = new Date(s.startedAt || s.timestamp)
                      return sessionDate.toDateString() === date.toDateString()
                    })
                    const hasSession = daySessions.length > 0

                    const isToday = i === 0
                    const dayName = days[date.getDay()]
                    const dayNum = date.getDate()

                    cards.push(
                      <div
                        key={dateKey}
                        className={`weekly-card ${isToday ? 'today' : ''} ${hasSession ? 'completed' : ''} ${selectedWeeklyDate === dateKey ? 'selected' : ''}`}
                        onClick={() => {
                          haptic.selection()
                          if (hasSession) {
                            // 해당 날짜 선택하여 세션 목록 표시
                            if (selectedWeeklyDate === dateKey) {
                              // 이미 선택된 날짜면 선택 해제
                              setSelectedWeeklyDate(null)
                              setSelectedWeeklySessions([])
                            } else {
                              setSelectedWeeklyDate(dateKey)
                              setSelectedWeeklySessions(daySessions)
                            }
                          } else if (isToday) {
                            // 오늘이면 전화하기
                            handleCall()
                          } else {
                            // 세션 없는 날짜 클릭 시 선택 해제
                            setSelectedWeeklyDate(null)
                            setSelectedWeeklySessions([])
                          }
                        }}
                      >
                        <span className="weekly-card-day">{dayName}</span>
                        <span className="weekly-card-date">{dayNum}</span>
                        {hasSession && (
                          <div className="weekly-card-check">
                            <Check size={12} color="#fff" />
                          </div>
                        )}
                      </div>
                    )
                  }
                  return cards
                })()}
              </div>

              {/* 선택된 날짜의 세션 목록 */}
              {selectedWeeklyDate && selectedWeeklySessions.length > 0 && (
                <div className="weekly-sessions-list">
                  <div className="weekly-sessions-header">
                    <span className="weekly-sessions-title">
                      {selectedWeeklyDate.split('-')[1]}월 {selectedWeeklyDate.split('-')[2]}일 대화
                    </span>
                    <span className="weekly-sessions-count">{selectedWeeklySessions.length}개</span>
                  </div>
                  {selectedWeeklySessions.map((session) => (
                    <div
                      key={session.sessionId}
                      className="weekly-session-item"
                      onClick={() => navigate('/script', {
                        state: {
                          sessionId: session.sessionId,
                          isDbSession: true,
                          sessionData: session
                        }
                      })}
                    >
                      <div className="weekly-session-info">
                        <span className="weekly-session-time">
                          {new Date(session.startedAt).toLocaleTimeString('ko-KR', {
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: true
                          })}
                        </span>
                        <span className="weekly-session-words">{session.wordCount || 0}단어</span>
                      </div>
                      <ChevronRight size={16} color="#ccc" />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 최근 학습 요약 */}
            {dbSessions.length > 0 && (
              <div className="home-section-card">
                <h3 className="home-section-title">최근 대화</h3>
                {dbSessions.slice(0, 3).map((session) => (
                  <div
                    key={session.sessionId}
                    className="recent-session-card"
                    onClick={() => navigate('/script', {
                      state: {
                        sessionId: session.sessionId,
                        isDbSession: true,
                        sessionData: session
                      }
                    })}
                  >
                    <div className="recent-session-info">
                      <span className="recent-session-date">
                        {formatSessionDate(session.startedAt)}
                      </span>
                      <span className="recent-session-words">
                        {session.wordCount || 0}단어
                      </span>
                    </div>
                    <ChevronRight size={18} color="#9ca3af" />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'call' && (
          <div className="call-tab-content">
            {/* 예습/복습 미니멀 카드 */}
            <div className="minimal-cards-row">
              <div className="minimal-card" onClick={() => navigate('/call-preview')}>
                <div className="minimal-card-icon">
                  <Sparkles size={20} />
                </div>
                <div className="minimal-card-text">
                  <span className="minimal-card-label">예습</span>
                  <span className="minimal-card-desc">오늘의 표현 미리보기</span>
                </div>
                <ChevronRight size={18} color="#ccc" />
              </div>
              <div className="minimal-card" onClick={() => navigate('/practice')}>
                <div className="minimal-card-icon">
                  <RotateCcw size={20} />
                </div>
                <div className="minimal-card-text">
                  <span className="minimal-card-label">복습</span>
                  <span className="minimal-card-desc">배운 내용 다시보기</span>
                </div>
                <ChevronRight size={18} color="#ccc" />
              </div>
            </div>

            {/* 오늘의 학습 진행률 */}
            <TodayProgress />

            {/* Tutor Card */}
            <div className="tutor-card" onClick={() => { haptic.light(); setShowTutorSettingsSheet(true) }}>
              <div className="tutor-edit-icon">
                <Pencil size={14} />
              </div>
              <div className="tutor-avatar-wrapper">
                <div className="tutor-avatar">
                  {tutorImage ? (
                    <img src={tutorImage} alt={tutorName} className="tutor-avatar-img" />
                  ) : (
                    <span>{tutorInitial}</span>
                  )}
                </div>
              </div>

              <div className="tutor-tags">
                {personalityTags.map(tag => (
                  <span key={tag} className="personality-tag">{tag}</span>
                ))}
              </div>

              <h2 className="tutor-name">{tutorName}</h2>

              <div className="tutor-info-tags">
                <span className="info-tag">#{accentLabel}</span>
                <span className="info-tag">#{genderLabel}</span>
              </div>
            </div>

            {/* Call Button */}
            <button className="call-btn" onClick={handleCall}>
              바로 전화하기
            </button>

            {/* 월별 내역 섹션 */}
            <div className="call-history-section">
              <div className="month-navigator">
                <div className="month-nav-left">
                  <h2 className="month-title">{currentMonth.getMonth() + 1}월</h2>
                  <div className="month-arrows">
                    <button onClick={() => changeMonth(-1)}>
                      <ChevronLeft size={20} />
                    </button>
                    <button onClick={() => changeMonth(1)}>
                      <ChevronRight size={20} />
                    </button>
                  </div>
                </div>
                {filteredDbSessions.length > 0 && (
                  <button className="delete-all-btn" onClick={handleDeleteAllSessions}>
                    <Trash2 size={14} />
                    <span>전체 삭제</span>
                  </button>
                )}
              </div>

              <label className="filter-checkbox">
                <div
                  className={`checkbox ${filterAnalysisOnly ? 'checked' : ''}`}
                  onClick={() => setFilterAnalysisOnly(!filterAnalysisOnly)}
                >
                  {filterAnalysisOnly && <Check size={14} />}
                </div>
                <span>AI 분석 있는 대화만 보기</span>
              </label>

              {/* 스크롤 가능한 내역 영역 */}
              <div className="history-scroll-area">
                {filteredDbSessions.length > 0 ? (
                  filteredDbSessions.map((session) => {
                    const hasAnalysis = (session.wordCount || 0) >= 150
                    const words = session.wordCount || 0
                    const duration = session.duration ? Math.round(session.duration / 60) : 0
                    return (
                      <div key={session.sessionId} className="call-card-v2">
                        <div className="call-card-header">
                          <div className="call-card-info">
                            <p className="call-date-v2">{formatSessionDate(session.startedAt)}</p>
                            <div className="call-stats">
                              <span className="call-stat">{words}단어</span>
                              {duration > 0 && <span className="call-stat">{duration}분</span>}
                            </div>
                          </div>
                          <div className="call-card-btns">
                            <button
                              className="quick-review-btn"
                              onClick={() => handleNavClick(() => navigate('/practice', {
                                state: {
                                  sessionId: session.sessionId,
                                  isDbSession: true,
                                  sessionData: session
                                }
                              }))}
                            >
                              <RotateCcw size={14} />
                              <span>바로 복습</span>
                            </button>
                            <button
                              className="delete-session-btn"
                              onClick={() => handleDeleteSession(session.sessionId)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                        <div className="call-card-actions">
                          <button
                            className="call-action-chip"
                            onClick={() => handleNavClick(() => navigate('/script', {
                              state: {
                                sessionId: session.sessionId,
                                isDbSession: true,
                                sessionData: session
                              }
                            }))}
                          >
                            <FileText size={12} />
                            <span>스크립트</span>
                          </button>
                          {hasAnalysis && (
                            <button
                              className="call-action-chip"
                              onClick={() => handleNavClick(() => navigate('/analysis', {
                                state: {
                                  sessionId: session.sessionId,
                                  isDbSession: true,
                                  sessionData: session
                                }
                              }))}
                            >
                              <TrendingUp size={12} />
                              <span>AI 분석</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })
                ) : (
                  <div className="empty-history-small">
                    <p>이 달에는 전화 내역이 없어요</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'schedule' && (
          <div className="schedule-section">
            {/* 오늘의 일정 입력 */}
            <DailyScheduleInput />

            {/* 월간 학습 캘린더 */}
            <LearningCalendar onDateSelect={handleCalendarDateSelect} />

            {/* 선택된 날짜 학습 내역 */}
            {selectedCalendarDate && (
              <div className="selected-date-card">
                <div className="selected-date-header">
                  <span className="selected-date-title">{formatSelectedDate(selectedCalendarDate)}</span>
                  <button
                    className="selected-date-close"
                    onClick={() => {
                      setSelectedCalendarDate(null)
                      setSelectedDateData(null)
                    }}
                  >
                    닫기
                  </button>
                </div>
                {selectedDateData ? (
                  <div className="selected-date-items">
                    <div className={`selected-date-item ${selectedDateData.quiz ? 'done' : ''}`}>
                      <span className="item-label">퀴즈</span>
                      <span className="item-status">{selectedDateData.quiz ? '완료' : '미완료'}</span>
                    </div>
                    <div className={`selected-date-item ${selectedDateData.call ? 'done' : ''}`}>
                      <span className="item-label">수업</span>
                      <span className="item-status">{selectedDateData.call ? '완료' : '미완료'}</span>
                    </div>
                    <div className={`selected-date-item ${selectedDateData.review ? 'done' : ''}`}>
                      <span className="item-label">복습</span>
                      <span className="item-status">{selectedDateData.review ? '완료' : '미완료'}</span>
                    </div>
                  </div>
                ) : (
                  <p className="selected-date-empty">학습 기록이 없어요</p>
                )}
              </div>
            )}

            {/* 구글 캘린더 연동 섹션 */}
            <GoogleCalendarSection onConnectionChange={handleGoogleConnectionChange} />
          </div>
        )}

        {activeTab === 'group' && (
          <GroupTab />
        )}

      </div>

      {/* 자동 팝업 오버레이 */}
      {showAutoPopup && (
        <IncomingCallOverlay
          type={autoPopupType}
          onAccept={handleAutoPopupAccept}
          onDismiss={handleAutoPopupDismiss}
        />
      )}

      {/* 나만의 AI 튜터 모달 */}
      <CustomTutorModal
        isOpen={showCustomTutorModal}
        onClose={() => setShowCustomTutorModal(false)}
        onSave={handleCustomTutorSave}
        existingTutor={customTutor}
      />

      {/* 전화 전 설정 시트 */}
      <PreCallSheet
        isOpen={showPreCallSheet}
        onClose={() => setShowPreCallSheet(false)}
        onStartCall={handleStartCall}
      />

      {/* 튜터 설정 바텀 시트 */}
      <TutorSettingsSheet
        isOpen={showTutorSettingsSheet}
        onClose={() => setShowTutorSettingsSheet(false)}
      />

      {/* 플로팅 전화하기 버튼 - 홈 탭에서만 표시 */}
      {activeTab === 'home' && (
        <button className="floating-call-btn-circle" onClick={handleCall}>
          <Phone size={28} color="#fff" />
        </button>
      )}
    </div>
  )
}

export default Home
