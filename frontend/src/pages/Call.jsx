import { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Mic, MicOff, Volume2, VolumeX, Captions, X, Target, Send, Hand, MessageCircleQuestion, ArrowRight, ArrowUp, CheckCircle, Sparkles, Keyboard, MoreVertical, Type, ChevronRight } from 'lucide-react'
import { sendMessage, textToSpeech, textToSpeechWithCustomVoice, playAudioBase64, speechToText, startSession, endSession, saveMessage, translateText, stopAllAudio, resetAudioAbort, analyzeConversation, getAnswerHints, getParaphrase, preprocessText } from '../utils/api'
import { isGoogleCalendarConnected, getTodayEvents, initGoogleCalendar } from '../utils/googleCalendar'
import AnswerHintPanel from '../components/AnswerHintPanel'
import { haptic, configureStatusBar } from '../utils/capacitor'
import { learningStateService } from '../services/learningStateService'
import { TranscribeStreamingClient } from '../utils/transcribeStreaming'
import { useUserSettings } from '../context'

// 자막 설정 옵션
const SUBTITLE_OPTIONS = [
  { id: 'all', label: '모두 보기' },
  { id: 'english', label: '영어만 보기' },
  { id: 'translation', label: '번역만 보기' },
  { id: 'off', label: '자막 끄기' },
]

// 자막 모드별 버튼 레이블
const SUBTITLE_BUTTON_LABELS = {
  all: '모두 보기',
  english: '영어만',
  translation: '번역만',
  off: '자막 끄기'
}

// 발화 구조 가이드 데이터
const SPEECH_STRUCTURE_GUIDES = {
  bpr: {
    title: 'BPR 구조',
    description: '배경 → 문제 → 요청 순서로 말해보세요',
    steps: [
      { key: 'B', label: 'Background', korean: '배경', example: '"I\'ve been working on this project for two weeks..."' },
      { key: 'P', label: 'Problem', korean: '문제', example: '"But we\'re facing an issue with the deadline..."' },
      { key: 'R', label: 'Resolution', korean: '요청', example: '"Could we discuss extending the timeline?"' },
    ]
  },
  star: {
    title: 'STAR 구조',
    description: '상황 → 과제 → 행동 → 결과 순서로 이야기해보세요',
    steps: [
      { key: 'S', label: 'Situation', korean: '상황', example: '"Last month at my company..."' },
      { key: 'T', label: 'Task', korean: '과제', example: '"I was asked to lead the new project..."' },
      { key: 'A', label: 'Action', korean: '행동', example: '"So I organized weekly meetings and..."' },
      { key: 'R', label: 'Result', korean: '결과', example: '"As a result, we finished ahead of schedule."' },
    ]
  }
}

// AI 응답에서 톤 지시어 제거 (예: *in a friendly tone*)
const cleanSubtitleText = (text) => {
  if (!text) return ''
  return text
    .replace(/\*[^*]+\*\s*/g, '')
    .replace(/^\s+/, '')
    .trim()
}

function Call() {
  const navigate = useNavigate()
  const location = useLocation()

  // 커스텀 시나리오 (맞춤 대화 입력에서 전달)
  const customScenario = location.state?.customScenario || null
  // 맞춤형 대화 설정 (1회성, PreCallSheet에서 전달)
  const customMessage = location.state?.customMessage || ''

  const [callTime, setCallTime] = useState(0)
  const [isListening, setIsListening] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isProcessingSTT, setIsProcessingSTT] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [isSpeakerOn, setIsSpeakerOn] = useState(true)
  const [subtitleMode, setSubtitleMode] = useState('all')
  const [showSubtitleModal, setShowSubtitleModal] = useState(false)
  const [showSettingsModal, setShowSettingsModal] = useState(false) // 통화 중 설정 모달
  const [handsFreeMode, setHandsFreeMode] = useState(true) // 핸즈프리 모드 (기본 ON)
  const [showTranslation, setShowTranslation] = useState(true) // 번역 표시
  const [messages, setMessages] = useState([])
  const [interimTranscript, setInterimTranscript] = useState('')
  const [currentSubtitle, setCurrentSubtitle] = useState('')
  const [displayedSubtitle, setDisplayedSubtitle] = useState('') // 표시용
  const [subtitleKey, setSubtitleKey] = useState(0) // 애니메이션 트리거용
  const [currentTranslation, setCurrentTranslation] = useState('')
  const [turnCount, setTurnCount] = useState(0)
  const [wordCount, setWordCount] = useState(0)
  const [showLearningGoal, setShowLearningGoal] = useState(true) // 오늘의 학습 목표 표시
  const [showStructureGuide, setShowStructureGuide] = useState(false) // 발화 구조 가이드 팝업

  // 패러프레이징 상태 (메시지 인덱스별)
  const [paraphrases, setParaphrases] = useState({}) // { messageIndex: { data, loading, expanded } }
  const chatMessagesRef = useRef(null) // 스크롤용

  // 다음 대답 힌트 상태
  const [answerHints, setAnswerHints] = useState([])
  const [hintsLoading, setHintsLoading] = useState(false)
  const [showHintPanel, setShowHintPanel] = useState(true)
  const lastAiMessageRef = useRef('')

  // Refs for accurate cumulative tracking (fixes React state batching issue)
  const turnCountRef = useRef(0)
  const wordCountRef = useRef(0)
  const [sttMode, setSttMode] = useState('streaming') // 'streaming' | 'transcribe'
  const [userSpeaking, setUserSpeaking] = useState(false) // 사용자가 말하는 중인지
  const [streamingText, setStreamingText] = useState('') // 실시간 스트리밍 텍스트

  // 텍스트 입력 모드 (말 못할 때 타이핑용)
  const [showTextInput, setShowTextInput] = useState(false)
  const [textInputValue, setTextInputValue] = useState('')
  const textInputRef = useRef(null)
  const textModeRef = useRef(false) // 텍스트 모드 ref (자동 전송 방지용)

  // 세션 관리 (DynamoDB 저장용)
  const [sessionId] = useState(() => crypto.randomUUID())
  const sessionStartedRef = useRef(false)

  // 구글 캘린더 일정 (AI 컨텍스트용)
  const calendarEventsRef = useRef([])

  const timerRef = useRef(null)
  const audioRef = useRef(null)
  const mediaRecorderRef = useRef(null)
  const audioChunksRef = useRef([])
  const silenceTimerRef = useRef(null)
  const streamRef = useRef(null)

  // VAD (Voice Activity Detection) refs
  const audioContextRef = useRef(null)
  const analyserRef = useRef(null)
  const vadIntervalRef = useRef(null)
  const lastSpeechTimeRef = useRef(Date.now())
  const isSpeakingUserRef = useRef(false) // 사용자가 현재 말하고 있는지

  // Streaming STT refs
  const streamingClientRef = useRef(null)
  const streamingStreamRef = useRef(null) // Streaming용 별도 MediaStream
  const finalTranscriptRef = useRef('') // 최종 확정 텍스트
  const silenceAfterSpeechTimerRef = useRef(null) // 말 끝난 후 침묵 타이머

  // 자막 스트리밍 효과용 refs
  const subtitleStreamRef = useRef(null)
  const subtitleWordsRef = useRef([])

  // Refs for closure-safe state access
  const isListeningRef = useRef(false)
  const isMutedRef = useRef(false)
  const isProcessingSTTRef = useRef(false)
  const sttModeRef = useRef('transcribe')
  const handsFreeRef = useRef(true) // 핸즈프리 모드 ref
  const conversationStartedRef = useRef(false) // Prevent double start in StrictMode
  const audioInitializedRef = useRef(false) // Prevent double audio init in StrictMode
  const isEndingCallRef = useRef(false) // 통화 종료 중 플래그 (새 오디오 재생 방지)
  const pendingTranscriptRef = useRef('') // 핸즈프리 OFF 시 대기 중인 텍스트

  // 컴포넌트 마운트 시 오디오 abort 플래그 초기화
  useEffect(() => {
    resetAudioAbort()
    isEndingCallRef.current = false
  }, [])

  // Context에서 튜터 설정 가져오기
  const { settings, tutorName, tutorInitial, tutorImage, gender } = useUserSettings()

  // 오늘의 학습 목표 메시지 생성
  const getLearningGoalMessage = () => {
    const { correctionFocus, speechStructureGuide, speechStructureType } = settings

    // 발화 구조 가이드가 활성화된 경우
    if (speechStructureGuide) {
      if (speechStructureType === 'bpr') {
        return "오늘은 '배경 → 문제 → 요청' 순서로 말하는 것만 연습합니다"
      } else if (speechStructureType === 'star') {
        return "오늘은 'STAR 방식'으로 이야기하는 것만 연습합니다"
      }
    }

    // 맞춤 교정 포인트가 선택된 경우
    if (correctionFocus) {
      const focusMessages = {
        grammar: "오늘은 문법 정확도에만 집중합니다",
        vocabulary: "오늘은 다양한 어휘 사용에만 집중합니다",
        pronunciation: "오늘은 자연스러운 발음과 억양에만 집중합니다",
        fluency: "오늘은 막힘없이 유창하게 말하는 것에만 집중합니다"
      }
      return focusMessages[correctionFocus] || null
    }

    return null // 설정된 목표가 없으면 null 반환
  }

  const learningGoalMessage = getLearningGoalMessage()

  // 다음 대답 힌트 생성 함수
  const generateAnswerHints = async (aiMessage) => {
    // 힌트 기능이 비활성화되어 있으면 스킵 (easy 난이도는 자동 활성화)
    const hintsEnabled = settings.answerHintsEnabled || settings.difficulty === 'easy'
    if (!hintsEnabled) return

    // 같은 메시지에 대해 중복 생성 방지
    if (lastAiMessageRef.current === aiMessage) return
    lastAiMessageRef.current = aiMessage

    setHintsLoading(true)
    try {
      const result = await getAnswerHints(messages, aiMessage, settings)
      if (result.hints && result.hints.length > 0) {
        setAnswerHints(result.hints)
      }
    } catch (err) {
      console.error('[Call] Hint generation error:', err)
      setAnswerHints([])
    } finally {
      setHintsLoading(false)
    }
  }

  // AI 응답 완료 후 힌트 생성
  useEffect(() => {
    if (!isSpeaking && lastAiMessageRef.current) {
      // 힌트 기능 활성화 여부 확인
      const hintsEnabled = settings.answerHintsEnabled || settings.difficulty === 'easy'
      if (hintsEnabled) {
        generateAnswerHints(lastAiMessageRef.current)
      }
    }
  }, [isSpeaking])

  // 새 메시지 추가 시 자동 스크롤
  useEffect(() => {
    if (chatMessagesRef.current) {
      chatMessagesRef.current.scrollTop = chatMessagesRef.current.scrollHeight
    }
  }, [messages, displayedSubtitle])

  // VAD 설정
  const VAD_THRESHOLD = 30 // 음성 감지 임계값 (0-255, 낮을수록 민감) - 카페 등 시끄러운 환경 고려
  const SILENCE_DURATION = 3000 // 침묵으로 판단하는 시간 (ms) - 3초 (영어 학습자가 생각할 시간 충분히 확보)
  const MIN_SPEECH_DURATION = 500 // 최소 발화 시간 (ms) - 너무 짧은 소음 무시
  const MAX_RECORDING_TIME = 60000 // 최대 녹음 시간 60초 (안전장치)
  const maxRecordingTimerRef = useRef(null)

  // Sync refs with state (for closure-safe access)
  useEffect(() => { isListeningRef.current = isListening }, [isListening])
  useEffect(() => { isMutedRef.current = isMuted }, [isMuted])
  useEffect(() => { isProcessingSTTRef.current = isProcessingSTT }, [isProcessingSTT])
  useEffect(() => { sttModeRef.current = sttMode }, [sttMode])
  useEffect(() => { handsFreeRef.current = handsFreeMode }, [handsFreeMode])
  useEffect(() => { textModeRef.current = showTextInput }, [showTextInput])

  // 타이머
  useEffect(() => {
    timerRef.current = setInterval(() => {
      setCallTime(prev => prev + 1)
    }, 1000)
    return () => clearInterval(timerRef.current)
  }, [])

  // 페이지 이탈 시 모든 오디오 강제 중지
  useEffect(() => {
    return () => {
      // 전역 오디오 모두 중지 (가장 먼저 호출)
      stopAllAudio()
      console.log('[Audio] stopAllAudio called on unmount')

      // ElevenLabs/Polly 오디오 중지 (로컬 ref도 정리)
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current.currentTime = 0
        audioRef.current = null
        console.log('[Audio] Local audio ref stopped on unmount')
      }
      // Web Speech API 중지
      if ('speechSynthesis' in window) {
        speechSynthesis.cancel()
        console.log('[TTS] Speech synthesis cancelled on unmount')
      }
      // 자막 스트리밍 중지
      if (subtitleStreamRef.current) {
        clearInterval(subtitleStreamRef.current)
        subtitleStreamRef.current = null
      }
    }
  }, [])

  // 마이크 및 음성 인식 초기화 (StrictMode에서 중복 초기화 방지)
  useEffect(() => {
    if (audioInitializedRef.current) return
    audioInitializedRef.current = true
    initializeAudio()
    return () => {
      cleanupAudio()
    }
  }, [])

  const initializeAudio = async () => {
    // 마이크 스트림 초기화 + VAD 설정
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 16000,
        }
      })
      streamRef.current = stream
      console.log('[STT] Microphone stream initialized')

      // VAD용 AudioContext 및 Analyser 설정
      const audioContext = new (window.AudioContext || window.webkitAudioContext)()
      audioContextRef.current = audioContext

      const analyser = audioContext.createAnalyser()
      analyser.fftSize = 512
      analyser.smoothingTimeConstant = 0.5
      analyserRef.current = analyser

      const source = audioContext.createMediaStreamSource(stream)
      source.connect(analyser)

      console.log('[VAD] Audio analyser initialized')
    } catch (err) {
      console.error('[STT] Microphone access error:', err)
      setSttMode('transcribe') // 마이크 접근 실패 시 batch Transcribe로 폴백
    }
  }

  const cleanupAudio = () => {
    // 전역 오디오 모두 중지 (가장 먼저)
    stopAllAudio()

    // ElevenLabs/Polly 오디오 중지 (로컬 ref 정리)
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
      audioRef.current = null
      console.log('[Audio] Audio element stopped in cleanup')
    }

    // TTS 음성 중지 (Web Speech API)
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel()
    }

    // Streaming STT 정리
    if (streamingClientRef.current) {
      streamingClientRef.current.stop()
      streamingClientRef.current = null
    }
    if (streamingStreamRef.current) {
      streamingStreamRef.current.getTracks().forEach(track => track.stop())
      streamingStreamRef.current = null
    }
    if (silenceAfterSpeechTimerRef.current) {
      clearTimeout(silenceAfterSpeechTimerRef.current)
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop()
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
    }
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current)
    }
    if (maxRecordingTimerRef.current) {
      clearTimeout(maxRecordingTimerRef.current)
    }
    // VAD 정리
    if (vadIntervalRef.current) {
      clearInterval(vadIntervalRef.current)
    }
    if (audioContextRef.current) {
      audioContextRef.current.close()
    }
  }

  // VAD 모니터링 시작
  const startVADMonitoring = () => {
    if (!analyserRef.current) {
      console.log('[VAD] Analyser not available')
      return
    }

    // 기존 VAD 인터벌 정리
    if (vadIntervalRef.current) {
      clearInterval(vadIntervalRef.current)
    }

    lastSpeechTimeRef.current = Date.now()
    isSpeakingUserRef.current = false
    let speechStartTime = null

    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount)

    vadIntervalRef.current = setInterval(() => {
      if (!isListeningRef.current || isProcessingSTTRef.current) {
        return
      }

      analyserRef.current.getByteFrequencyData(dataArray)

      // 평균 볼륨 계산
      let sum = 0
      for (let i = 0; i < dataArray.length; i++) {
        sum += dataArray[i]
      }
      const average = sum / dataArray.length

      const now = Date.now()

      // 음성 감지됨 (임계값 초과)
      if (average > VAD_THRESHOLD) {
        if (!isSpeakingUserRef.current) {
          console.log('[VAD] Speech started, level:', average.toFixed(1))
          speechStartTime = now
          setUserSpeaking(true) // UI 업데이트
        }
        isSpeakingUserRef.current = true
        lastSpeechTimeRef.current = now
      } else {
        // 음성 감지 안됨
        const silenceTime = now - lastSpeechTimeRef.current

        // 충분히 말한 후 침묵이 지속되면 녹음 중지
        if (isSpeakingUserRef.current && silenceTime > SILENCE_DURATION) {
          const speechDuration = speechStartTime ? (lastSpeechTimeRef.current - speechStartTime) : 0

          // 최소 발화 시간을 넘었을 때만 처리
          if (speechDuration >= MIN_SPEECH_DURATION) {
            console.log('[VAD] Silence detected after', speechDuration, 'ms of speech. Stopping...')
            isSpeakingUserRef.current = false
            setUserSpeaking(false) // UI 업데이트
            stopRecordingAndProcess()
          } else {
            // 너무 짧은 소음은 무시하고 계속 듣기
            console.log('[VAD] Short noise ignored, duration:', speechDuration, 'ms')
            isSpeakingUserRef.current = false
            setUserSpeaking(false) // UI 업데이트
            lastSpeechTimeRef.current = now
          }
        }
      }
    }, 100) // 100ms마다 체크

    console.log('[VAD] Monitoring started')
  }

  // VAD 모니터링 중지
  const stopVADMonitoring = () => {
    if (vadIntervalRef.current) {
      clearInterval(vadIntervalRef.current)
      vadIntervalRef.current = null
    }
    isSpeakingUserRef.current = false
    setUserSpeaking(false) // UI 업데이트
    console.log('[VAD] Monitoring stopped')
  }

  // ============================================
  // Streaming STT 함수들
  // ============================================

  // Streaming STT 시작
  const startStreamingSTT = async () => {
    // 텍스트 모드면 스트리밍 시작 안함
    if (textModeRef.current) {
      console.log('[Streaming] Blocked - text mode is ON')
      return
    }

    if (streamingClientRef.current) {
      console.log('[Streaming] Already running, stopping first...')
      await stopStreamingSTT()
    }

    try {
      console.log('[Streaming] Starting...')
      finalTranscriptRef.current = ''
      setStreamingText('')
      setInterimTranscript('')

      // 기존 마이크 스트림 재사용 (없으면 새로 생성)
      let stream = streamRef.current
      if (!stream || !stream.active) {
        console.log('[Streaming] Creating new microphone stream...')
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            sampleRate: 16000,
            echoCancellation: true,
            noiseSuppression: true,
          },
        })
        streamRef.current = stream
      } else {
        console.log('[Streaming] Reusing existing microphone stream')
      }
      streamingStreamRef.current = stream

      // Transcribe Streaming 클라이언트 생성
      const client = new TranscribeStreamingClient({
        language: 'en-US',
        sampleRate: 16000,
        onPartialTranscript: (text) => {
          // 실시간 부분 결과 - 확정된 텍스트 + 현재 부분을 합쳐서 표시
          const fullText = finalTranscriptRef.current
            ? finalTranscriptRef.current + ' ' + text
            : text

          setStreamingText(fullText)
          setInterimTranscript(text) // 현재 부분만 (디버그용)
          setUserSpeaking(true)

          // 음성이 감지되면 타이머 리셋
          lastSpeechTimeRef.current = Date.now()
          isSpeakingUserRef.current = true

          // 침묵 타이머 리셋
          if (silenceAfterSpeechTimerRef.current) {
            clearTimeout(silenceAfterSpeechTimerRef.current)
          }
        },
        onTranscript: (text) => {
          // 최종 확정 결과 - 이전 텍스트에 추가 (교체 X)
          console.log('[Streaming] Final transcript:', text)
          if (text && text.trim()) {
            // 이전 텍스트가 있으면 공백으로 연결
            if (finalTranscriptRef.current) {
              finalTranscriptRef.current += ' ' + text.trim()
            } else {
              finalTranscriptRef.current = text.trim()
            }
            console.log('[Streaming] Accumulated transcript:', finalTranscriptRef.current)

            // streamingText도 업데이트 (전체 텍스트 반영)
            setStreamingText(finalTranscriptRef.current)

            // 핸즈프리 ON + 텍스트 모드 OFF 일 때만 자동 전송 (1.5초 침묵 후)
            // 텍스트 모드면 자동 전송 안함
            if (handsFreeRef.current && !textModeRef.current) {
              if (silenceAfterSpeechTimerRef.current) {
                clearTimeout(silenceAfterSpeechTimerRef.current)
              }
              silenceAfterSpeechTimerRef.current = setTimeout(() => {
                // 다시 한번 텍스트 모드 체크
                if (finalTranscriptRef.current && !textModeRef.current) {
                  const finalText = finalTranscriptRef.current
                  finalTranscriptRef.current = ''
                  processStreamingResult(finalText)
                }
              }, 1500)
            }
          }
        },
        onError: (error) => {
          console.error('[Streaming] Error:', error)
          // 스트리밍 실패 시 batch 모드로 폴백
          setSttMode('transcribe')
          stopStreamingSTT()
          startListening()
        },
        onClose: () => {
          console.log('[Streaming] Connection closed')
        },
        onOpen: () => {
          console.log('[Streaming] Connection opened')
          setIsListening(true)
        },
      })

      streamingClientRef.current = client
      await client.start(stream)

    } catch (error) {
      console.error('[Streaming] Start error:', error)
      // 폴백: batch Transcribe 모드로 전환
      setSttMode('transcribe')
      startListening()
    }
  }

  // Streaming STT 중지 (마이크 스트림은 유지하여 재사용)
  const stopStreamingSTT = async () => {
    console.log('[Streaming] Stopping (keeping microphone stream alive)...')

    if (silenceAfterSpeechTimerRef.current) {
      clearTimeout(silenceAfterSpeechTimerRef.current)
      silenceAfterSpeechTimerRef.current = null
    }

    if (streamingClientRef.current) {
      streamingClientRef.current.stop()
      streamingClientRef.current = null
    }

    // 마이크 스트림은 종료하지 않음 - 재사용을 위해 유지
    // streamRef.current는 cleanupAudio()에서만 종료됨
    streamingStreamRef.current = null

    setIsListening(false)
    setUserSpeaking(false)
    setStreamingText('')
  }

  // Streaming 결과 처리
  const processStreamingResult = async (text) => {
    if (!text || !text.trim()) {
      // 텍스트가 없으면 다시 듣기
      if (handsFreeRef.current) {
        startStreamingSTT()
      }
      return
    }

    console.log('[Streaming] Processing result:', text)

    // 스트리밍 중지
    await stopStreamingSTT()

    // 핸즈프리 모드에 따라 처리
    if (handsFreeRef.current) {
      // 핸즈프리 ON: 자동 전송
      setInterimTranscript('')
      setStreamingText('')
      await handleUserSpeech(text)
    } else {
      // 핸즈프리 OFF: 텍스트 저장하고 전송 버튼 대기
      pendingTranscriptRef.current = text
      setStreamingText(text) // UI에 표시 유지
      setInterimTranscript(text)
      console.log('[Streaming] Waiting for manual send, text:', text)
    }
  }

  // 음성 인식 결과 전처리 (필러 단어 제거, 문장 정리)
  const preprocessTranscript = (text) => {
    if (!text) return ''

    let cleaned = text
      // 필러 단어 제거 (단독으로 있거나 문장 시작/끝에 있는 경우)
      .replace(/\b(um|uh|ah|er|like|you know|I mean|so|well|basically|actually)\b[,.]?\s*/gi, ' ')
      // 반복된 단어 제거 (I I → I, the the → the)
      .replace(/\b(\w+)\s+\1\b/gi, '$1')
      // "I. I'm" 같은 패턴 정리
      .replace(/\bI\.\s*I('m|'ve|'ll|'d)?\b/gi, "I$1")
      // 문장 끝의 불완전한 단어 제거 (for, the, a, to 등으로 끝나면 제거)
      .replace(/\s+(for|the|a|an|to|and|or|but|in|on|at|with)\s*\.?\s*$/gi, '')
      // 연속된 공백 정리
      .replace(/\s+/g, ' ')
      // 앞뒤 공백 제거
      .trim()

    // 첫 글자 대문자
    if (cleaned.length > 0) {
      cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
    }

    // 문장 끝에 마침표가 없으면 추가 (질문이 아닌 경우)
    if (cleaned.length > 0 && !/[.!?]$/.test(cleaned)) {
      cleaned += '.'
    }

    console.log('[Preprocess] Before:', text)
    console.log('[Preprocess] After:', cleaned)

    return cleaned
  }

  // 수동 전송 (핸즈프리 OFF 모드)
  const handleManualSend = async () => {
    // 침묵 타이머 취소 (자동 전송 방지)
    if (silenceAfterSpeechTimerRef.current) {
      clearTimeout(silenceAfterSpeechTimerRef.current)
      silenceAfterSpeechTimerRef.current = null
    }

    // streamingText에 이미 전체 텍스트가 들어있음 (확정 + 현재 부분)
    // 폴백: pendingTranscriptRef (processStreamingResult에서 설정된 것)
    const rawText = streamingText || pendingTranscriptRef.current || ''

    console.log('[Manual] Raw text to send:', rawText)

    if (!rawText || !rawText.trim()) {
      console.log('[Manual] No text to send')
      return
    }

    // 먼저 스트리밍 중지 (새 결과가 들어오지 않도록)
    if (isListening || streamingClientRef.current) {
      if (streamingClientRef.current) {
        streamingClientRef.current.stop()
        streamingClientRef.current = null
      }
      setIsListening(false)
    }

    // 모든 텍스트 상태 초기화 (먼저 UI 정리)
    finalTranscriptRef.current = ''
    pendingTranscriptRef.current = ''
    setStreamingText('')
    setInterimTranscript('')
    setUserSpeaking(false)

    // LLM 기반 텍스트 전처리 (필러 제거, 반복 제거, 문장 정리)
    let cleanedText = rawText.trim()
    try {
      console.log('[Manual] Calling LLM preprocessing...')
      const preprocessResult = await preprocessText(rawText)
      if (preprocessResult?.cleanedText) {
        cleanedText = preprocessResult.cleanedText
        console.log('[Manual] LLM preprocessed:', cleanedText)
      }
    } catch (err) {
      console.warn('[Manual] LLM preprocessing failed, using simple cleanup:', err)
      // 폴백: 간단한 정규식 전처리
      cleanedText = preprocessTranscript(rawText)
    }

    if (!cleanedText) {
      console.log('[Manual] No text after preprocessing, restarting listening')
      startListening()
      return
    }

    console.log('[Manual] Sending to AI:', cleanedText)
    await handleUserSpeech(cleanedText)
  }

  // 입력 취소 (핸즈프리 OFF 모드)
  const handleCancelInput = () => {
    pendingTranscriptRef.current = ''
    setStreamingText('')
    setInterimTranscript('')
    // 다시 듣기 시작
    startListening()
  }

  // 텍스트 입력 전송 (말 못할 때 타이핑)
  const handleTextSend = async () => {
    const text = textInputValue.trim()
    if (!text) return

    haptic.medium()
    setTextInputValue('')
    // 텍스트 모드 유지 (OFF 하지 않음)

    console.log('[TextInput] Sending typed text:', text)
    await handleUserSpeech(text)

    // 전송 후 다시 입력창에 포커스
    setTimeout(() => textInputRef.current?.focus(), 100)
  }

  // 텍스트 입력 토글
  const toggleTextInput = () => {
    haptic.light()
    setShowTextInput(prev => !prev)
    if (!showTextInput) {
      // 텍스트 입력 모드로 전환 시 마이크 중지 + 핸즈프리 OFF
      setHandsFreeMode(false)
      if (isListening && streamingClientRef.current) {
        streamingClientRef.current.stop()
        streamingClientRef.current = null
        setIsListening(false)
      }
      // 포커스
      setTimeout(() => textInputRef.current?.focus(), 100)
    }
    // 음성 모드로 복귀는 사용자가 직접 핸즈프리를 켜야 함 (자동 복귀 X)
  }

  // AWS Transcribe Batch로 처리
  const processWithTranscribe = async (audioBlob) => {
    setIsProcessingSTT(true)

    try {
      console.log('[STT] Sending audio to AWS Transcribe, size:', audioBlob.size)
      const result = await speechToText(audioBlob, 'en-US')

      // 처리 완료 - handleUserSpeech 호출 전에 플래그 해제
      setIsProcessingSTT(false)
      setInterimTranscript('')

      if (result.transcript && result.transcript.trim()) {
        console.log('[STT] Transcribe result:', result.transcript)
        await handleUserSpeech(result.transcript.trim())
      } else {
        console.log('[STT] No transcript returned, restarting...')
        startListening()
      }
    } catch (err) {
      console.error('[STT] Transcribe error:', err)
      setIsProcessingSTT(false)
      setInterimTranscript('')
      // Transcribe 실패 시 streaming 모드로 재시도
      setSttMode('streaming')
      startListening()
    }
  }

  // 녹음 중지 및 처리
  const stopRecordingAndProcess = () => {
    console.log('[STT] stopRecordingAndProcess called')

    // VAD 모니터링 중지
    stopVADMonitoring()

    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current)
    }
    if (maxRecordingTimerRef.current) {
      clearTimeout(maxRecordingTimerRef.current)
    }

    // MediaRecorder 중지 → onstop에서 처리
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      console.log('[STT] Stopping MediaRecorder, chunks:', audioChunksRef.current.length)
      mediaRecorderRef.current.stop()
    } else {
      console.log('[STT] MediaRecorder not recording, state:', mediaRecorderRef.current?.state)
    }

    setIsListening(false)
  }

  // 번역 가져오기 (비동기)
  const fetchTranslation = async (text) => {
    try {
      // 톤 지시어 제거 후 번역 (예: *in a friendly tone*)
      const cleanedText = cleanSubtitleText(text)
      const result = await translateText(cleanedText)
      if (result.translation) {
        setCurrentTranslation(result.translation)
        console.log('[Translation] Fetched:', result.translation)
      }
    } catch (err) {
      console.error('[Translation] Error:', err)
      setCurrentTranslation('')
    }
  }

  // 첫 인사 시작 (StrictMode에서 중복 실행 방지)
  useEffect(() => {
    if (conversationStartedRef.current) return
    conversationStartedRef.current = true
    startConversation()
  }, [])

  const startConversation = async () => {
    setIsLoading(true)
    try {
      // 0. 구글 캘린더 일정 로드 (AI 컨텍스트용) - 비활성화
      // 캘린더 연동 기능은 설정에서 활성화한 경우에만 사용
      // try {
      //   await initGoogleCalendar()
      //   if (isGoogleCalendarConnected()) {
      //     const events = await getTodayEvents()
      //     calendarEventsRef.current = events
      //     console.log('[Calendar] Loaded', events.length, 'events for AI context')
      //   }
      // } catch (calErr) {
      //   console.warn('[Calendar] Failed to load events:', calErr)
      // }

      // 1. DynamoDB에 세션 시작 기록
      if (!sessionStartedRef.current) {
        sessionStartedRef.current = true
        try {
          await startSession(sessionId, settings, tutorName)
          console.log('[DB] Session started:', sessionId)
        } catch (dbErr) {
          console.error('[DB] Failed to start session:', dbErr)
        }
      }

      // 2. AI 응답 받기 (커스텀 시나리오 + 맞춤형 대화 설정 포함)
      const callSettings = {
        ...settings,
        ...(customScenario && { customScenario }),
        ...(customMessage && { customMessage }),
        ...(calendarEventsRef.current.length > 0 && { calendarEvents: calendarEventsRef.current })
      }
      const response = await sendMessage([], callSettings)

      const aiMessage = {
        role: 'assistant',
        content: response.message,
        speaker: 'ai'
      }
      setMessages([aiMessage])
      setCurrentSubtitle(response.message)

      // 3. 번역 가져오기 (비동기, TTS 블로킹하지 않음)
      fetchTranslation(response.message)

      // 4. 첫 AI 메시지 DynamoDB에 저장
      try {
        await saveMessage(sessionId, {
          role: 'assistant',
          content: response.message,
          turnNumber: 0
        })
        console.log('[DB] First AI message saved')
      } catch (dbErr) {
        console.error('[DB] Failed to save message:', dbErr)
      }

      // 학습 목표 메시지 숨기기 (3초 후)
      setTimeout(() => setShowLearningGoal(false), 3000)

      // 힌트 생성을 위해 AI 메시지 저장
      lastAiMessageRef.current = response.message

      // API 응답 후 통화 종료 체크
      if (isEndingCallRef.current) {
        console.log('[StartConversation] Call ended during API - skipping TTS')
        return
      }

      await speakText(response.message)
    } catch (err) {
      console.error('Start conversation error:', err)

      // 에러 발생 시에도 통화 종료 체크
      if (isEndingCallRef.current) {
        return
      }

      const mockMessage = "Hello! This is " + tutorName + ". How are you doing today?"
      setMessages([{ speaker: 'ai', content: mockMessage }])
      setCurrentSubtitle(mockMessage)
      setTimeout(() => setShowLearningGoal(false), 3000)
      lastAiMessageRef.current = mockMessage
      await speakText(mockMessage)
    } finally {
      setIsLoading(false)
    }
  }

  // 자막 스트리밍 효과 (단어 단위로 자연스럽게 나타남)
  const showSubtitleWithFade = (text) => {
    const cleanedText = cleanSubtitleText(text)
    if (!cleanedText) return

    // 이전 스트리밍 중지
    if (subtitleStreamRef.current) {
      clearInterval(subtitleStreamRef.current)
      subtitleStreamRef.current = null
    }

    // 단어 단위로 분리
    const words = cleanedText.split(' ')
    subtitleWordsRef.current = words
    let currentIndex = 0

    // 초기 상태
    setDisplayedSubtitle('')
    setSubtitleKey(prev => prev + 1)

    // 단어별 스트리밍 (50ms 간격 = 초당 20단어)
    subtitleStreamRef.current = setInterval(() => {
      currentIndex++
      if (currentIndex <= words.length) {
        setDisplayedSubtitle(words.slice(0, currentIndex).join(' '))
      } else {
        clearInterval(subtitleStreamRef.current)
        subtitleStreamRef.current = null
      }
    }, 60) // 60ms per word for natural reading speed
  }

  const speakText = async (text) => {
    // 통화 종료 중이면 재생하지 않음
    if (isEndingCallRef.current) {
      console.log('[TTS] Blocked - call is ending')
      return
    }

    // 이미 재생 중인 오디오가 있으면 먼저 정지
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
      audioRef.current = null
    }
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel()
    }

    setIsSpeaking(true)
    setCurrentSubtitle(text)
    showSubtitleWithFade(text) // 페이드인 효과

    if (!isSpeakerOn) {
      setTimeout(() => {
        setIsSpeaking(false)
        startListening()
      }, 1000)
      return
    }

    try {
      let ttsResponse

      // 커스텀 음성(voiceId)이 있으면 ElevenLabs 커스텀 TTS 사용
      if (settings.voiceId) {
        console.log('[TTS] Using custom voice:', settings.voiceId)
        ttsResponse = await textToSpeechWithCustomVoice(text, settings.voiceId, settings)
      } else {
        ttsResponse = await textToSpeech(text, settings)
      }

      // 오디오 재생 전 한번 더 체크 (TTS 요청 중 통화 종료 가능)
      if (isEndingCallRef.current) {
        console.log('[TTS] Audio blocked - call ended during TTS request')
        setIsSpeaking(false)
        return
      }

      if (ttsResponse.audio) {
        await playAudioBase64(ttsResponse.audio, audioRef)
      }

      // 재생 완료 후에도 체크
      if (isEndingCallRef.current) {
        setIsSpeaking(false)
        return
      }

      setIsSpeaking(false)
      startListening()
    } catch (err) {
      console.error('TTS error:', err)

      // 에러 발생 시에도 통화 종료 체크
      if (isEndingCallRef.current) {
        setIsSpeaking(false)
        return
      }

      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text)
        utterance.lang = 'en-US'
        utterance.rate = settings.speed === 'slow' ? 0.8 : settings.speed === 'fast' ? 1.2 : 1.0

        utterance.onend = () => {
          setIsSpeaking(false)
          if (!isEndingCallRef.current) {
            startListening()
          }
        }

        speechSynthesis.speak(utterance)
      } else {
        setIsSpeaking(false)
        startListening()
      }
    }
  }

  const startListening = () => {
    // 통화 종료 중이면 시작하지 않음
    if (isEndingCallRef.current) {
      console.log('[STT] startListening blocked - call is ending')
      return
    }
    // 텍스트 모드면 음성 인식 시작 안함
    if (textModeRef.current) {
      console.log('[STT] startListening blocked - text mode is ON')
      return
    }
    if (isMutedRef.current || isProcessingSTTRef.current) {
      console.log('[STT] startListening blocked - muted:', isMutedRef.current, 'processing:', isProcessingSTTRef.current)
      return
    }

    console.log('[STT] startListening - mode:', sttModeRef.current)

    // Streaming 모드인 경우 별도 처리
    if (sttModeRef.current === 'streaming') {
      startStreamingSTT()
      return
    }

    setIsListening(true)
    audioChunksRef.current = []

    // MediaRecorder 새로 생성 (한번 stop된 MediaRecorder는 재사용 불가)
    if (streamRef.current && sttModeRef.current === 'transcribe') {
      try {
        const mediaRecorder = new MediaRecorder(streamRef.current, {
          mimeType: 'audio/webm;codecs=opus'
        })
        mediaRecorderRef.current = mediaRecorder

        mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            audioChunksRef.current.push(event.data)
          }
        }

        mediaRecorder.onstop = async () => {
          console.log('[STT] MediaRecorder stopped, chunks:', audioChunksRef.current.length)
          if (audioChunksRef.current.length > 0) {
            const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' })
            console.log('[STT] Audio blob size:', audioBlob.size, 'bytes')
            audioChunksRef.current = []

            if (sttModeRef.current === 'transcribe' && audioBlob.size > 1000) {
              console.log('[STT] Sending to Transcribe...')
              await processWithTranscribe(audioBlob)
            } else {
              console.log('[STT] Skipped - mode:', sttModeRef.current, 'size:', audioBlob.size)
              startListening()
            }
          } else {
            console.log('[STT] No audio chunks, restarting')
            startListening()
          }
        }

        mediaRecorder.start(500)
        console.log('[STT] MediaRecorder started (new instance)')
      } catch (err) {
        console.error('[STT] MediaRecorder create error:', err)
      }
    }

    // VAD 모니터링 시작 (실시간 음성 감지)
    startVADMonitoring()

    // 최대 녹음 시간 안전장치 (60초)
    if (maxRecordingTimerRef.current) {
      clearTimeout(maxRecordingTimerRef.current)
    }
    maxRecordingTimerRef.current = setTimeout(() => {
      console.log('[STT] Max recording time (60s) reached, processing...')
      if (isListeningRef.current && !isProcessingSTTRef.current) {
        stopRecordingAndProcess()
      }
    }, MAX_RECORDING_TIME)
  }

  const stopListening = () => {
    // Streaming 모드인 경우
    if (sttModeRef.current === 'streaming') {
      stopStreamingSTT()
      return
    }

    // VAD 모니터링 중지
    stopVADMonitoring()

    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current)
    }
    if (maxRecordingTimerRef.current) {
      clearTimeout(maxRecordingTimerRef.current)
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      try {
        mediaRecorderRef.current.stop()
      } catch (e) {}
    }

    setIsListening(false)
  }

  const toggleMute = () => {
    haptic.medium()
    if (isMuted) {
      setIsMuted(false)
      startListening()
    } else {
      setIsMuted(true)
      stopListening()
    }
  }

  const toggleSpeaker = () => {
    haptic.light()
    setIsSpeakerOn(!isSpeakerOn)
    if (isSpeakerOn) {
      if (audioRef.current) {
        audioRef.current.pause()
      }
      if ('speechSynthesis' in window) {
        speechSynthesis.cancel()
      }
    }
  }

  const handleUserSpeech = async (text) => {
    if (!text.trim()) return
    // 통화 종료 중이면 처리하지 않음
    if (isEndingCallRef.current) return

    // Use refs for accurate cumulative tracking (fixes React state batching issue)
    turnCountRef.current += 1
    const wordsInText = text.split(' ').filter(w => w.length > 0).length
    wordCountRef.current += wordsInText

    const newTurnCount = turnCountRef.current
    const newWordCount = wordCountRef.current

    console.log('[WordCount] Added', wordsInText, 'words, total:', newWordCount, 'turn:', newTurnCount)

    const userMessage = {
      role: 'user',
      content: text,
      speaker: 'user',
      turnNumber: newTurnCount,
      totalWords: newWordCount
    }

    const updatedMessages = [...messages, userMessage]
    setMessages(updatedMessages)
    setTurnCount(newTurnCount)
    setWordCount(newWordCount)
    setCurrentSubtitle(text)

    // 사용자 메시지 DynamoDB에 저장
    try {
      await saveMessage(sessionId, {
        role: 'user',
        content: text,
        turnNumber: newTurnCount
      })
      console.log('[DB] User message saved, turn:', newTurnCount)
    } catch (dbErr) {
      console.error('[DB] Failed to save user message:', dbErr)
    }

    stopListening()
    setIsLoading(true)

    try {
      const apiMessages = updatedMessages.map(m => ({
        role: m.role || (m.speaker === 'ai' ? 'assistant' : 'user'),
        content: m.content
      }))

      // 커스텀 시나리오 + 맞춤형 대화 설정 포함
      const callSettings = {
        ...settings,
        ...(customScenario && { customScenario }),
        ...(customMessage && { customMessage }),
        ...(calendarEventsRef.current.length > 0 && { calendarEvents: calendarEventsRef.current })
      }
      const response = await sendMessage(apiMessages, callSettings)

      const aiMessage = {
        role: 'assistant',
        content: response.message,
        speaker: 'ai'
      }

      setMessages(prev => [...prev, aiMessage])

      // 번역 가져오기 (비동기, TTS 블로킹하지 않음)
      fetchTranslation(response.message)

      // AI 응답 DynamoDB에 저장
      try {
        await saveMessage(sessionId, {
          role: 'assistant',
          content: response.message,
          turnNumber: newTurnCount
        })
        console.log('[DB] AI response saved, turn:', newTurnCount)
      } catch (dbErr) {
        console.error('[DB] Failed to save AI message:', dbErr)
      }

      // 힌트 생성을 위해 AI 메시지 저장
      lastAiMessageRef.current = response.message

      // API 응답 후 통화 종료 체크
      if (isEndingCallRef.current) {
        console.log('[Chat] Call ended during API request - skipping TTS')
        return
      }

      await speakText(response.message)
    } catch (err) {
      console.error('Chat error:', err)
      // 에러 발생 시에도 통화 종료 체크
      if (!isEndingCallRef.current) {
        setTimeout(() => startListening(), 1000)
      }
    } finally {
      setIsLoading(false)
    }
  }

  // 패러프레이징 버튼 클릭 핸들러 (온디맨드 LLM 호출)
  const handleParaphraseClick = async (messageIndex, messageContent) => {
    haptic.light()

    // 이미 로딩 중이면 무시
    if (paraphrases[messageIndex]?.loading) return

    // 이미 데이터가 있으면 토글만
    if (paraphrases[messageIndex]?.data) {
      setParaphrases(prev => ({
        ...prev,
        [messageIndex]: {
          ...prev[messageIndex],
          expanded: !prev[messageIndex].expanded
        }
      }))
      return
    }

    // 새로 요청
    setParaphrases(prev => ({
      ...prev,
      [messageIndex]: { loading: true, expanded: true, data: null }
    }))

    try {
      const result = await getParaphrase(messageContent, settings)
      console.log('[Paraphrase] Result for message', messageIndex, ':', result)

      const paraphraseData = result?.paraphrase || null
      setParaphrases(prev => ({
        ...prev,
        [messageIndex]: {
          loading: false,
          expanded: true,
          data: paraphraseData,
          noCorrection: !paraphraseData && result?.success // API 성공했지만 교정 없음
        }
      }))
    } catch (err) {
      console.error('[Paraphrase] Error:', err)
      setParaphrases(prev => ({
        ...prev,
        [messageIndex]: { loading: false, expanded: false, data: null, error: true }
      }))
    }
  }

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const handleEndCall = async () => {
    // 중복 호출 방지
    if (isEndingCallRef.current) return
    isEndingCallRef.current = true

    haptic.heavy() // 통화 종료는 강한 햅틱
    clearInterval(timerRef.current)

    // 1. 모든 상태 플래그 먼저 초기화 (새 오디오 재생 방지)
    setIsSpeaking(false)
    setIsListening(false)
    setIsLoading(false)

    // 2. 전역 오디오 중지 (api.js)
    stopAllAudio()

    // 3. 로컬 오디오 ref 중지
    if (audioRef.current) {
      try {
        audioRef.current.pause()
        audioRef.current.currentTime = 0
        audioRef.current.src = ''
        audioRef.current = null
      } catch (e) {
        console.warn('[EndCall] Audio ref cleanup error:', e)
      }
    }

    // 4. Web Speech API 중지
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel()
    }

    // 5. 자막 스트리밍 중지
    if (subtitleStreamRef.current) {
      clearInterval(subtitleStreamRef.current)
      subtitleStreamRef.current = null
    }

    // 6. 모든 audio 태그 강제 중지 (안전장치)
    document.querySelectorAll('audio').forEach(audio => {
      try {
        audio.pause()
        audio.currentTime = 0
        audio.src = ''
      } catch (e) {}
    })

    // 7. cleanupAudio 호출 (STT, VAD 등 정리)
    cleanupAudio()

    // Use ref values for accurate counts (state may be stale due to batching)
    const finalTurnCount = turnCountRef.current
    const finalWordCount = wordCountRef.current
    console.log('[EndCall] Final counts - turns:', finalTurnCount, 'words:', finalWordCount)

    // DynamoDB에 세션 종료 기록 + 세션 요약 생성
    try {
      const endResult = await endSession(sessionId, callTime, finalTurnCount, finalWordCount, messages)
      console.log('[DB] Session ended:', sessionId, 'summaryGenerated:', endResult.summaryGenerated)
    } catch (dbErr) {
      console.error('[DB] Failed to end session:', dbErr)
    }

    // Note: 사용자 정보 추출은 AgentCore Memory가 자동으로 처리 (end_session 시)

    // 학습 상태 저장 (Zeigarnik Effect - 상태 기반 알림용)
    try {
      // 짧은 대화는 중단된 대화로 저장 (3턴 미만 또는 1분 미만)
      if (finalTurnCount < 3 || callTime < 60) {
        const lastAiMessage = messages.filter(m => m.role === 'assistant').pop()
        learningStateService.saveInterruptedConversation({
          sessionId,
          topic: customScenario?.title || settings.topic || '일상 대화',
          lastMessage: lastAiMessage?.content?.substring(0, 100) || '',
          scenario: customScenario,
          turnCount: finalTurnCount
        })
        console.log('[LearningState] Interrupted conversation saved')
      }

      // AI 분석 결과에서 문법 교정/표현 추출 (비동기)
      if (messages.length >= 4) {
        analyzeConversation(messages)
          .then(result => {
            // API 응답: { analysis: {...}, success: true }
            const analysisData = result?.analysis
            if (analysisData) {
              // 문법 교정 저장
              if (analysisData.grammar_corrections?.length > 0) {
                learningStateService.addGrammarCorrections(analysisData.grammar_corrections, sessionId)
                console.log('[LearningState] Grammar corrections saved:', analysisData.grammar_corrections.length)
              }
              // 새로운 표현 저장 (suggested_words + advanced_words)
              const expressions = [
                ...(analysisData.vocabulary?.suggested_words || []),
                ...(analysisData.vocabulary?.advanced_words || [])
              ]
              if (expressions.length > 0) {
                learningStateService.addExpressions(
                  expressions.map(word => ({ phrase: word, sessionId })),
                  sessionId
                )
                console.log('[LearningState] Expressions saved:', expressions.length)
              }
            }
          })
          .catch(err => console.error('[LearningState] Analysis error:', err))
      }
    } catch (stateErr) {
      console.error('[LearningState] Save error:', stateErr)
    }

    const result = {
      duration: callTime,
      messages: messages,
      date: new Date().toISOString(),
      turnCount: finalTurnCount,
      wordCount: finalWordCount,
      tutorName,
      sessionId // 세션 ID 추가
    }
    localStorage.setItem('lastCallResult', JSON.stringify(result))

    const history = JSON.parse(localStorage.getItem('callHistory') || '[]')
    const now = new Date()
    history.unshift({
      id: Date.now(),
      sessionId, // 세션 ID 추가
      timestamp: now.toISOString(),
      date: now.toLocaleDateString('ko-KR'),
      fullDate: now.toLocaleString('ko-KR'),
      duration: formatTime(callTime),
      durationSeconds: callTime,
      words: finalWordCount,
      turnCount: finalTurnCount,
      tutorName
    })
    localStorage.setItem('callHistory', JSON.stringify(history.slice(0, 50)))

    navigate('/result')
  }

  const getSubtitleContent = () => {
    if (subtitleMode === 'off') return null
    if (subtitleMode === 'english') return displayedSubtitle || ''
    if (subtitleMode === 'translation') return currentTranslation || '(번역 준비 중...)'
    return displayedSubtitle || ''
  }

  const subtitleContent = getSubtitleContent()

  return (
    <div className="ringle-call">
      {/* Header - X 버튼과 설정 버튼 */}
      <div className="call-header">
        <button className="header-btn" onClick={handleEndCall}>
          <X size={24} color="white" />
        </button>
        <div className="call-timer-header">{formatTime(callTime)}</div>
        <button className="header-btn" onClick={() => setShowSettingsModal(true)}>
          <MoreVertical size={22} color="white" />
        </button>
      </div>

      {/* Main Call Area - 채팅 형식 */}
      <div className="call-main">
        {/* Tutor Header */}
        <div className="tutor-header">
          <div className="tutor-avatar-small">
            {tutorImage ? (
              <img src={tutorImage} alt={tutorName} className="tutor-avatar-img" />
            ) : (
              <span>{tutorInitial}</span>
            )}
          </div>
          <h1 className="tutor-name-small">{tutorName}</h1>
        </div>

        {/* 오늘의 학습 목표 배너 */}
        {showLearningGoal && learningGoalMessage && (
          <div className="learning-goal-banner">
            <Target size={14} />
            <span>{learningGoalMessage}</span>
          </div>
        )}

        {/* 채팅 메시지 영역 - 카톡처럼 모든 메시지 표시 */}
        <div className="chat-messages" ref={chatMessagesRef}>
          {messages.map((message, index) => {
            // AI가 말하는 중이고, 이게 마지막 AI 메시지면 스킵 (displayedSubtitle로 표시됨)
            const isLastAssistantMessage = message.role === 'assistant' &&
              index === messages.length - 1
            const skipForSpeaking = isLastAssistantMessage && isSpeaking

            return (
              <div key={index}>
                {/* 사용자 메시지 */}
                {message.role === 'user' && (
                  <div className="user-message-wrapper">
                    <div className="user-message">
                      <p>{message.content}</p>
                    </div>
                    {/* 패러프레이징 버튼 - 모든 사용자 메시지에 표시 */}
                    <button
                      className={`paraphrase-toggle-btn ${paraphrases[index]?.expanded ? 'active' : ''} ${paraphrases[index]?.loading ? 'loading' : ''}`}
                      onClick={() => handleParaphraseClick(index, message.content)}
                    >
                      {paraphrases[index]?.loading ? (
                        <div className="btn-spinner"></div>
                      ) : (
                        <Sparkles size={14} />
                      )}
                      <span>패러프레이징</span>
                    </button>
                    {/* 패러프레이징 카드 (인라인) - Hey Ring 스타일 */}
                    {paraphrases[index]?.expanded && paraphrases[index]?.data && (
                      <div className="paraphrase-inline-card">
                        <p className="paraphrase-label">문장 구조와 자연스러운 표현 개선</p>
                        <p className="paraphrase-corrected">{paraphrases[index].data.corrected}</p>
                        <div className="paraphrase-explanation">{paraphrases[index].data.explanation}</div>
                      </div>
                    )}
                    {/* 교정 없음 - 자연스러운 문장 */}
                    {paraphrases[index]?.expanded && !paraphrases[index]?.loading && paraphrases[index]?.noCorrection && (
                      <div className="paraphrase-inline-card no-correction">
                        <p className="paraphrase-label success">✓ 잘 말했어요!</p>
                        <p className="paraphrase-corrected">교정할 내용이 없습니다. 자연스러운 표현이에요.</p>
                      </div>
                    )}
                    {/* API 오류 */}
                    {paraphrases[index]?.expanded && !paraphrases[index]?.loading && paraphrases[index]?.error && (
                      <div className="paraphrase-inline-card error">
                        <p className="paraphrase-label">분석 실패</p>
                        <p className="paraphrase-corrected">다시 시도해주세요.</p>
                      </div>
                    )}
                    {/* 로딩 중 스켈레톤 */}
                    {paraphrases[index]?.expanded && paraphrases[index]?.loading && (
                      <div className="paraphrase-inline-card loading">
                        <div className="skeleton-text"></div>
                        <div className="skeleton-text short"></div>
                      </div>
                    )}
                  </div>
                )}

                {/* AI 메시지 - 말하는 중인 마지막 메시지는 스킵 */}
                {message.role === 'assistant' && subtitleMode !== 'off' && !skipForSpeaking && (
                  <div className="ai-message">
                    <p className="ai-text">{cleanSubtitleText(message.content)}</p>
                  </div>
                )}
              </div>
            )
          })}

          {/* 현재 AI가 말하는 중인 텍스트 (스트리밍 효과) */}
          {subtitleMode !== 'off' && isSpeaking && displayedSubtitle && (
            <div className="ai-message current">
              <p className="ai-text">{displayedSubtitle}</p>
              {subtitleMode === 'all' && currentTranslation && (
                <p className="ai-translation">{currentTranslation}</p>
              )}
            </div>
          )}

          {/* Loading Indicator - AI 응답 대기 중 */}
          {isLoading && (
            <div className="loading-indicator">
              <div className="dot-wave">
                <span></span><span></span><span></span>
              </div>
            </div>
          )}
        </div>



      </div>


      {/* 다음 대답 힌트 패널 */}
      {(settings.answerHintsEnabled || settings.difficulty === 'easy') && (
        <AnswerHintPanel
          hints={answerHints}
          loading={hintsLoading}
          visible={showHintPanel && !isSpeaking && !userSpeaking}
          onToggle={() => setShowHintPanel(!showHintPanel)}
        />
      )}

      {/* Bottom Input Area */}
      <div className="call-bottom-area">
        {/* 텍스트 모드 표시 */}
        {showTextInput && (
          <div className="mode-indicator text-mode">
            <Keyboard size={14} />
            <span>텍스트 모드</span>
          </div>
        )}

        {/* 음성 모드일 때 파동 표시 (AI 말하지 않을 때, 핸즈프리 ON/OFF 상관없이) */}
        {!showTextInput && !isSpeaking && !isLoading && (
          <div className="voice-status-area">
            {/* 파동 */}
            <div className="listening-waves-center">
              <span></span><span></span><span></span><span></span><span></span>
            </div>

            {/* 핸즈프리 OFF일 때만 전송 버튼 */}
            {!handsFreeMode && (
              <button
                className="send-arrow-btn"
                onClick={handleManualSend}
              >
                <ArrowUp size={20} />
              </button>
            )}
          </div>
        )}

        {/* 입력 영역 - 텍스트 모드일 때만 표시 */}
        {showTextInput && (
          <div className="input-row">
            <div className="input-wrapper text-mode">
              <input
                ref={textInputRef}
                type="text"
                value={textInputValue}
                onChange={e => setTextInputValue(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !e.nativeEvent.isComposing && handleTextSend()}
                placeholder="Type in English..."
                className="chat-input"
              />

              {/* 전송 버튼 */}
              <button
                className={`input-action-btn send`}
                onClick={handleTextSend}
                disabled={!textInputValue.trim()}
              >
                <ArrowUp size={20} />
              </button>
            </div>
          </div>
        )}

        {/* 종료 버튼 */}
        <button className="end-call-btn-new" onClick={handleEndCall}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85-.18.18-.43.28-.7.28-.28 0-.53-.11-.71-.29L.29 13.08c-.18-.17-.29-.42-.29-.7 0-.28.11-.53.29-.71C3.34 8.78 7.46 7 12 7s8.66 1.78 11.71 4.67c.18.18.29.43.29.71 0 .28-.11.53-.29.71l-2.48 2.48c-.18.18-.43.29-.71.29-.27 0-.52-.11-.7-.28-.79-.74-1.69-1.36-2.67-1.85-.33-.16-.56-.5-.56-.9v-3.1C15.15 9.25 13.6 9 12 9z"/>
          </svg>
          <span>종료</span>
        </button>
      </div>

      {/* 통화 중 설정 - 모던 바텀시트 */}
      {showSettingsModal && (
        <div className="call-settings-overlay" onClick={() => setShowSettingsModal(false)}>
          <div className="call-settings-sheet" onClick={e => e.stopPropagation()}>
            <div className="sheet-handle" />

            <div className="sheet-content">
              {/* 번역 */}
              <div className="sheet-item">
                <div className="sheet-item-info">
                  <Captions size={20} className="sheet-icon" />
                  <div className="sheet-item-text">
                    <span className="sheet-item-title">자막 번역</span>
                    <span className="sheet-item-desc">AI 응답에 한국어 번역 표시</span>
                  </div>
                </div>
                <button
                  className={`ios-toggle ${showTranslation ? 'on' : ''}`}
                  onClick={() => {
                    haptic.selection()
                    setShowTranslation(!showTranslation)
                    if (showTranslation) {
                      setSubtitleMode('english')
                    } else {
                      setSubtitleMode('all')
                    }
                  }}
                >
                  <div className="toggle-knob" />
                </button>
              </div>

              {/* 핸즈프리 */}
              <div className="sheet-item">
                <div className="sheet-item-info">
                  <Hand size={20} className="sheet-icon" />
                  <div className="sheet-item-text">
                    <span className="sheet-item-title">핸즈프리</span>
                    <span className="sheet-item-desc">말 끝나면 자동 전송 (OFF 시 수동 전송)</span>
                  </div>
                </div>
                <button
                  className={`ios-toggle ${handsFreeMode ? 'on' : ''}`}
                  onClick={() => {
                    haptic.selection()
                    setHandsFreeMode(!handsFreeMode)
                    // 텍스트 모드 OFF
                    if (!handsFreeMode) {
                      setShowTextInput(false)
                      startListening()
                    }
                  }}
                >
                  <div className="toggle-knob" />
                </button>
              </div>

              {/* 텍스트 모드 */}
              <div className="sheet-item">
                <div className="sheet-item-info">
                  <Keyboard size={20} className="sheet-icon" />
                  <div className="sheet-item-text">
                    <span className="sheet-item-title">텍스트 모드</span>
                    <span className="sheet-item-desc">타이핑으로만 대화 (음성 인식 OFF)</span>
                  </div>
                </div>
                <button
                  className={`ios-toggle ${showTextInput ? 'on' : ''}`}
                  onClick={() => {
                    haptic.selection()
                    const newValue = !showTextInput
                    setShowTextInput(newValue)
                    if (newValue) {
                      // 텍스트 모드 ON → 음성 인식 중지, 자동 음성 OFF
                      setHandsFreeMode(false)
                      if (isListening && streamingClientRef.current) {
                        streamingClientRef.current.stop()
                        streamingClientRef.current = null
                        setIsListening(false)
                      }
                      setTimeout(() => textInputRef.current?.focus(), 100)
                    }
                  }}
                >
                  <div className="toggle-knob" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 발화 구조 가이드 팝업 모달 */}
      {showStructureGuide && settings.speechStructureType && (
        <div className="modal-overlay" onClick={() => setShowStructureGuide(false)}>
          <div className="structure-guide-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{SPEECH_STRUCTURE_GUIDES[settings.speechStructureType]?.title || '발화 구조 가이드'}</h3>
              <button className="close-btn" onClick={() => setShowStructureGuide(false)}>
                <X size={24} color="#9ca3af" />
              </button>
            </div>
            <div className="structure-guide-content">
              <p className="guide-description">
                {SPEECH_STRUCTURE_GUIDES[settings.speechStructureType]?.description}
              </p>
              <div className="guide-steps">
                {SPEECH_STRUCTURE_GUIDES[settings.speechStructureType]?.steps.map((step, index) => (
                  <div key={step.key} className="guide-step">
                    <div className="step-header">
                      <span className="step-key">{step.key}</span>
                      <div className="step-labels">
                        <span className="step-label">{step.label}</span>
                        <span className="step-korean">{step.korean}</span>
                      </div>
                      {index < SPEECH_STRUCTURE_GUIDES[settings.speechStructureType].steps.length - 1 && (
                        <ArrowRight size={16} className="step-arrow" />
                      )}
                    </div>
                    <p className="step-example">{step.example}</p>
                  </div>
                ))}
              </div>
              <button
                className="guide-confirm-btn"
                onClick={() => {
                  haptic.selection()
                  setShowStructureGuide(false)
                }}
              >
                <CheckCircle size={18} />
                <span>이해했어요!</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .ringle-call {
          min-height: 100vh;
          background: #111;
          display: flex;
          flex-direction: column;
        }

        /* 헤더 - X버튼, 타이머, 설정버튼 */
        .call-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 16px;
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          z-index: 10;
          background: #111;
        }

        .header-btn {
          width: 40px;
          height: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(255, 255, 255, 0.1);
          border-radius: 50%;
          border: none;
          cursor: pointer;
          transition: background 0.2s;
        }

        .header-btn:active {
          background: rgba(255, 255, 255, 0.2);
        }

        .call-timer-header {
          font-size: 14px;
          color: rgba(255, 255, 255, 0.6);
          font-variant-numeric: tabular-nums;
        }

        .call-main {
          flex: 1;
          display: flex;
          flex-direction: column;
          padding: 70px 16px 160px;
          overflow: hidden;
          min-height: 0; /* flex 스크롤 이슈 해결 */
        }

        /* 튜터 헤더 */
        .tutor-header {
          display: flex;
          flex-direction: column;
          align-items: center;
          margin-bottom: 16px;
        }

        .tutor-avatar-small {
          width: 48px;
          height: 48px;
          background: #fff;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 6px;
          overflow: hidden;
          border: 2px solid rgba(255, 255, 255, 0.2);
        }

        .tutor-avatar-small span {
          font-size: 18px;
          font-weight: 600;
          color: #111;
        }

        .tutor-avatar-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .tutor-name-small {
          font-size: 16px;
          font-weight: 600;
          color: white;
          margin: 0;
        }

        /* 오늘의 학습 목표 배너 */
        .learning-goal-banner {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px 12px;
          background: linear-gradient(135deg, rgba(59, 130, 246, 0.2) 0%, rgba(139, 92, 246, 0.2) 100%);
          border: 1px solid rgba(139, 92, 246, 0.3);
          border-radius: 10px;
          margin-bottom: 12px;
          animation: goalFadeIn 0.5s ease-out;
        }

        .learning-goal-banner svg {
          color: #a78bfa;
          flex-shrink: 0;
        }

        .learning-goal-banner span {
          color: white;
          font-size: 12px;
          font-weight: 500;
          line-height: 1.4;
        }

        @keyframes goalFadeIn {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        /* 채팅 메시지 영역 */
        .chat-messages {
          flex: 1;
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 16px;
          overflow-y: auto;
          padding-bottom: 20px;
          -webkit-overflow-scrolling: touch;
        }

        /* 사용자 메시지 */
        .user-message-wrapper {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 8px;
        }

        .user-message {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          max-width: 85%;
          background: rgba(255, 255, 255, 0.12);
          border-radius: 16px;
          padding: 14px 16px;
        }

        .user-message p {
          color: white;
          font-size: 14px;
          line-height: 1.5;
          margin: 0;
          flex: 1;
        }

        .retry-btn {
          flex-shrink: 0;
          width: 28px;
          height: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: none;
          border: none;
          color: rgba(255, 255, 255, 0.4);
          cursor: pointer;
          padding: 0;
        }

        /* 패러프레이징 토글 버튼 */
        .paraphrase-toggle-btn {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 6px 12px;
          background: rgba(239, 68, 68, 0.15);
          border: 1px solid rgba(239, 68, 68, 0.3);
          border-radius: 16px;
          color: #f87171;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
        }

        .paraphrase-toggle-btn.active {
          background: rgba(239, 68, 68, 0.25);
          border-color: rgba(239, 68, 68, 0.5);
        }

        .paraphrase-toggle-btn.loading {
          opacity: 0.7;
          pointer-events: none;
        }

        .btn-spinner {
          width: 14px;
          height: 14px;
          border: 2px solid rgba(248, 113, 113, 0.3);
          border-top-color: #f87171;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }

        /* 패러프레이징 인라인 카드 - Hey Ring 스타일 */
        .paraphrase-inline-card {
          max-width: 90%;
          background: linear-gradient(135deg, rgba(99, 102, 241, 0.15) 0%, rgba(139, 92, 246, 0.12) 100%);
          border: 1px solid rgba(139, 92, 246, 0.3);
          border-radius: 16px;
          padding: 16px 18px;
          animation: cardFadeIn 0.3s ease;
          margin-top: 8px;
        }

        @keyframes cardFadeIn {
          from { opacity: 0; transform: translateY(-8px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .paraphrase-label {
          color: rgba(167, 139, 250, 0.9);
          font-size: 11px;
          font-weight: 600;
          margin: 0 0 10px 0;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .paraphrase-corrected {
          color: white;
          font-size: 15px;
          line-height: 1.6;
          margin: 0 0 14px 0;
          font-weight: 600;
          padding-bottom: 12px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        }

        .paraphrase-explanation {
          color: rgba(255, 255, 255, 0.75);
          font-size: 13px;
          line-height: 1.7;
          margin: 0;
          white-space: pre-wrap;
        }

        /* 스켈레톤 로딩 */
        .paraphrase-inline-card.loading {
          padding: 16px;
        }

        .skeleton-text {
          height: 14px;
          background: linear-gradient(90deg, rgba(255,255,255,0.1) 25%, rgba(255,255,255,0.2) 50%, rgba(255,255,255,0.1) 75%);
          background-size: 200% 100%;
          border-radius: 4px;
          margin-bottom: 8px;
          animation: shimmer 1.5s infinite;
        }

        .skeleton-text.short {
          width: 60%;
        }

        @keyframes shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }

        /* 교정 없음 스타일 */
        .paraphrase-inline-card.no-correction {
          background: linear-gradient(135deg, rgba(34, 197, 94, 0.15) 0%, rgba(22, 163, 74, 0.12) 100%);
          border-color: rgba(34, 197, 94, 0.3);
        }

        .paraphrase-label.success {
          color: #22c55e;
        }

        /* 오류 스타일 */
        .paraphrase-inline-card.error {
          background: linear-gradient(135deg, rgba(239, 68, 68, 0.15) 0%, rgba(220, 38, 38, 0.12) 100%);
          border-color: rgba(239, 68, 68, 0.3);
        }

        .paraphrase-inline-card.error .paraphrase-label {
          color: #ef4444;
        }

        /* AI 메시지 */
        .ai-message {
          width: 100%;
          padding: 12px 0;
        }

        .ai-message.current {
          animation: fadeIn 0.3s ease;
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        .ai-text {
          color: white;
          font-size: 15px;
          font-weight: 500;
          line-height: 1.6;
          margin: 0 0 6px 0;
        }

        .ai-translation {
          color: rgba(255, 255, 255, 0.5);
          font-size: 13px;
          line-height: 1.5;
          margin: 0 0 12px 0;
        }

        .message-actions {
          display: flex;
          gap: 8px;
        }

        .action-btn {
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: none;
          border: none;
          color: rgba(255, 255, 255, 0.4);
          cursor: pointer;
          padding: 0;
        }

        /* Speaking Indicator */
        .speaking-indicator,
        .loading-indicator {
          display: flex;
          justify-content: center;
          padding: 12px 0;
        }

        .dot-wave {
          display: flex;
          align-items: center;
          gap: 3px;
        }

        .dot-wave span {
          width: 6px;
          height: 6px;
          background: rgba(255, 255, 255, 0.4);
          border-radius: 50%;
          animation: dotWave 1.2s infinite ease-in-out;
        }

        .dot-wave span:nth-child(1) { animation-delay: 0s; }
        .dot-wave span:nth-child(2) { animation-delay: 0.1s; }
        .dot-wave span:nth-child(3) { animation-delay: 0.2s; }
        .dot-wave span:nth-child(4) { animation-delay: 0.3s; }
        .dot-wave span:nth-child(5) { animation-delay: 0.4s; }

        @keyframes dotWave {
          0%, 60%, 100% { opacity: 0.4; transform: scale(1); }
          30% { opacity: 1; transform: scale(1.2); }
        }

        /* 듣기 인디케이터 - 하단 고정 */
        .listening-indicator-bottom {
          position: fixed;
          bottom: 150px;
          left: 0;
          right: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          padding: 12px;
        }

        .listening-text {
          font-size: 12px;
          color: rgba(255, 255, 255, 0.5);
        }

        .listening-wave-bar {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 2px;
          height: 20px;
        }

        .listening-wave-bar span {
          width: 2px;
          height: 100%;
          background: rgba(255, 255, 255, 0.3);
          border-radius: 1px;
          animation: waveBar 1s infinite ease-in-out;
        }

        .listening-wave-bar span:nth-child(1) { animation-delay: 0s; }
        .listening-wave-bar span:nth-child(2) { animation-delay: 0.05s; }
        .listening-wave-bar span:nth-child(3) { animation-delay: 0.1s; }
        .listening-wave-bar span:nth-child(4) { animation-delay: 0.15s; }
        .listening-wave-bar span:nth-child(5) { animation-delay: 0.2s; }
        .listening-wave-bar span:nth-child(6) { animation-delay: 0.25s; }
        .listening-wave-bar span:nth-child(7) { animation-delay: 0.3s; }
        .listening-wave-bar span:nth-child(8) { animation-delay: 0.35s; }
        .listening-wave-bar span:nth-child(9) { animation-delay: 0.4s; }
        .listening-wave-bar span:nth-child(10) { animation-delay: 0.45s; }
        .listening-wave-bar span:nth-child(11) { animation-delay: 0.5s; }
        .listening-wave-bar span:nth-child(12) { animation-delay: 0.55s; }
        .listening-wave-bar span:nth-child(13) { animation-delay: 0.6s; }
        .listening-wave-bar span:nth-child(14) { animation-delay: 0.65s; }
        .listening-wave-bar span:nth-child(15) { animation-delay: 0.7s; }
        .listening-wave-bar span:nth-child(16) { animation-delay: 0.75s; }
        .listening-wave-bar span:nth-child(17) { animation-delay: 0.8s; }
        .listening-wave-bar span:nth-child(18) { animation-delay: 0.85s; }
        .listening-wave-bar span:nth-child(19) { animation-delay: 0.9s; }
        .listening-wave-bar span:nth-child(20) { animation-delay: 0.95s; }

        @keyframes waveBar {
          0%, 100% { transform: scaleY(0.3); opacity: 0.3; }
          50% { transform: scaleY(1); opacity: 1; }
        }

        .processing-indicator span {
          color: white;
          font-size: 14px;
        }

        .spinner {
          width: 20px;
          height: 20px;
          border: 2px solid rgba(255, 255, 255, 0.3);
          border-top-color: white;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .listening-indicator {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          margin-top: 24px;
        }

        .pulse-ring {
          width: 60px;
          height: 60px;
          border: 3px solid rgba(34, 197, 94, 0.5);
          border-radius: 50%;
          animation: pulse 1.5s ease-out infinite;
        }

        @keyframes pulse {
          0% { transform: scale(0.8); opacity: 1; }
          100% { transform: scale(1.4); opacity: 0; }
        }

        .listening-indicator span {
          color: rgba(255, 255, 255, 0.6);
          font-size: 14px;
        }

        /* User Speaking Indicator */
        .user-speaking-indicator {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          margin-top: 24px;
        }

        .user-speaking-indicator span {
          color: #22c55e;
          font-size: 14px;
          font-weight: 500;
        }

        .sound-waves {
          display: flex;
          align-items: center;
          gap: 4px;
          height: 40px;
        }

        .sound-waves span {
          width: 6px;
          background: #22c55e;
          border-radius: 3px;
          animation: soundWave 0.8s ease-in-out infinite;
        }

        .sound-waves span:nth-child(1) { height: 15px; animation-delay: 0s; }
        .sound-waves span:nth-child(2) { height: 25px; animation-delay: 0.1s; }
        .sound-waves span:nth-child(3) { height: 35px; animation-delay: 0.2s; }
        .sound-waves span:nth-child(4) { height: 25px; animation-delay: 0.3s; }
        .sound-waves span:nth-child(5) { height: 15px; animation-delay: 0.4s; }

        @keyframes soundWave {
          0%, 100% { transform: scaleY(1); }
          50% { transform: scaleY(1.5); }
        }

        .interim-transcript {
          margin-top: 20px;
          padding: 12px 20px;
          background: rgba(34, 197, 94, 0.2);
          border-radius: 12px;
          border: 1px solid rgba(34, 197, 94, 0.3);
          max-width: 90%;
        }

        .interim-transcript p {
          color: rgba(255, 255, 255, 0.9);
          font-size: 16px;
          text-align: center;
        }

        .call-controls {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 16px 20px;
          padding-bottom: 36px;
          gap: 24px;
        }

        .control-buttons {
          display: flex;
          justify-content: center;
          gap: 48px;
        }

        .control-btn {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
          background: none;
          color: rgba(255, 255, 255, 0.7);
          min-width: 56px;
        }

        .control-btn.active {
          color: #fff;
        }

        .control-btn span {
          font-size: 11px;
          white-space: nowrap;
        }

        .end-call-btn {
          width: 64px;
          height: 64px;
          background: #ef4444;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 16px rgba(239, 68, 68, 0.4);
        }

        .end-call-btn:active {
          transform: scale(0.95);
        }

        /* 핸즈프리 OFF 모드 컨트롤 - Hey Ring 스타일 */
        .call-controls.handsfree-off {
          padding: 20px;
          padding-bottom: 40px;
        }

        .heyring-controls {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 20px;
        }

        .heyring-cancel-btn {
          width: 52px;
          height: 52px;
          background: rgba(239, 68, 68, 0.85);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s;
        }

        .heyring-cancel-btn:active {
          transform: scale(0.92);
          background: rgba(239, 68, 68, 1);
        }

        .heyring-send-btn {
          width: 58px;
          height: 58px;
          background: rgba(255, 255, 255, 0.15);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s;
        }

        .heyring-send-btn:not(:disabled):active {
          background: rgba(255, 255, 255, 0.3);
          transform: scale(0.92);
        }

        .heyring-send-btn:disabled {
          opacity: 0.4;
        }

        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.5);
          display: flex;
          align-items: flex-end;
          justify-content: center;
          z-index: 1000;
        }

        .subtitle-modal {
          background: white;
          border-radius: 24px 24px 0 0;
          width: 100%;
          max-width: 480px;
          padding: 24px 0;
          animation: slideUp 0.3s ease;
        }

        @keyframes slideUp {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }

        .subtitle-modal .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0 20px 16px;
          border-bottom: 1px solid #f3f4f6;
        }

        .subtitle-modal .modal-header h3 {
          font-size: 18px;
          font-weight: 600;
          color: #1f2937;
        }

        .subtitle-modal .close-btn {
          background: none;
          padding: 4px;
        }

        .modal-options {
          padding: 8px 0;
        }

        .modal-options .option-item {
          width: 100%;
          padding: 16px 20px;
          text-align: left;
          font-size: 16px;
          color: #374151;
          background: white;
          border: none;
          transition: background 0.2s;
        }

        .modal-options .option-item:hover {
          background: #f9fafb;
        }

        .modal-options .option-item.selected {
          background: #f5f5f5;
          color: #111;
          font-weight: 500;
        }

        /* 설정 모달 */
        .settings-modal {
          background: white;
          border-radius: 24px 24px 0 0;
          width: 100%;
          max-width: 480px;
          padding: 24px 0 32px;
          animation: slideUp 0.3s ease;
        }

        .settings-modal .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0 20px 16px;
          border-bottom: 1px solid #f3f4f6;
        }

        .settings-modal .modal-header h3 {
          font-size: 18px;
          font-weight: 600;
          color: #1f2937;
        }

        .settings-modal .close-btn {
          background: none;
          padding: 4px;
        }

        .settings-options {
          padding: 8px 0;
        }

        .setting-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 20px;
          border-bottom: 1px solid #f3f4f6;
          background: white;
          width: 100%;
          border: none;
          text-align: left;
        }

        .setting-item.clickable {
          cursor: pointer;
        }

        .setting-item.clickable:active {
          background: #f9fafb;
        }

        .setting-left {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .setting-left span {
          font-size: 16px;
          color: #374151;
        }

        /* 토글 스위치 */
        .toggle-switch {
          width: 52px;
          height: 32px;
          background: #d1d5db;
          border-radius: 16px;
          position: relative;
          cursor: pointer;
          transition: background 0.2s;
          border: none;
          padding: 0;
        }

        .toggle-switch.active {
          background: #22c55e;
        }

        .toggle-thumb {
          width: 28px;
          height: 28px;
          background: white;
          border-radius: 50%;
          position: absolute;
          top: 2px;
          left: 2px;
          transition: transform 0.2s;
          box-shadow: 0 2px 4px rgba(0,0,0,0.15);
        }

        .toggle-switch.active .toggle-thumb {
          transform: translateX(20px);
        }

        /* 발화 구조 가이드 플로팅 버튼 */
        .structure-guide-fab {
          position: fixed;
          bottom: 240px;
          right: 16px;
          width: 48px;
          height: 48px;
          background: linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          border: none;
          cursor: pointer;
          box-shadow: 0 4px 16px rgba(139, 92, 246, 0.4);
          z-index: 100;
          animation: fabPulse 2s ease-in-out infinite;
          transition: transform 0.2s;
        }

        .structure-guide-fab:active {
          transform: scale(0.95);
        }

        @keyframes fabPulse {
          0%, 100% {
            box-shadow: 0 4px 16px rgba(139, 92, 246, 0.4);
          }
          50% {
            box-shadow: 0 4px 24px rgba(139, 92, 246, 0.6);
          }
        }

        /* 발화 구조 가이드 모달 */
        .structure-guide-modal {
          background: white;
          border-radius: 24px 24px 0 0;
          width: 100%;
          max-width: 480px;
          padding: 24px 0 32px;
          animation: slideUp 0.3s ease;
          max-height: 85vh;
          overflow-y: auto;
        }

        .structure-guide-modal .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0 20px 16px;
          border-bottom: 1px solid #f3f4f6;
        }

        .structure-guide-modal .modal-header h3 {
          font-size: 18px;
          font-weight: 600;
          color: #1f2937;
        }

        .structure-guide-modal .close-btn {
          background: none;
          padding: 4px;
        }

        .structure-guide-content {
          padding: 20px;
        }

        .guide-description {
          font-size: 15px;
          color: #6b7280;
          text-align: center;
          margin-bottom: 24px;
          line-height: 1.5;
        }

        .guide-steps {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .guide-step {
          background: #f9fafb;
          border-radius: 16px;
          padding: 16px;
          border: 1px solid #e5e7eb;
        }

        .step-header {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 8px;
        }

        .step-key {
          width: 36px;
          height: 36px;
          background: linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%);
          color: white;
          font-size: 16px;
          font-weight: 700;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .step-labels {
          display: flex;
          flex-direction: column;
          gap: 2px;
          flex: 1;
        }

        .step-label {
          font-size: 15px;
          font-weight: 600;
          color: #1f2937;
        }

        .step-korean {
          font-size: 13px;
          color: #6b7280;
        }

        .step-arrow {
          color: #9ca3af;
        }

        .step-example {
          font-size: 14px;
          color: #4b5563;
          background: white;
          padding: 10px 14px;
          border-radius: 10px;
          font-style: italic;
          line-height: 1.4;
          border: 1px solid #e5e7eb;
        }

        .guide-confirm-btn {
          width: 100%;
          margin-top: 24px;
          padding: 16px;
          background: linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%);
          color: white;
          font-size: 16px;
          font-weight: 600;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          border: none;
          cursor: pointer;
          transition: opacity 0.2s;
        }

        .guide-confirm-btn:active {
          opacity: 0.9;
        }
      `}</style>
    </div>
  )
}

export default Call
