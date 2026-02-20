/**
 * @file pages/MorningQuiz.jsx
 * @description 아침 영어 듣기 퀴즈 페이지
 */

import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Play, Pause, RotateCcw, Volume2, CheckCircle, XCircle } from 'lucide-react'
import {
  textToSpeech,
  playAudioBase64,
  speakWithBrowserTTS,
  resetAudioAbort,
  getPendingQuiz,
  saveQuizResult as saveQuizResultToServer,
  generateAndSaveQuiz
} from '../utils/api'
import { haptic } from '../utils/capacitor'
import {
  buildPersonalizedQuiz,
  saveQuizResult as saveQuizResultLocal,
  generateCallSettingsFromQuiz,
  loadRecentCorrections,
  generateListeningQuizQuestions
} from '../utils/learningCycle'
import './MorningQuiz.css'

function MorningQuiz() {
  const navigate = useNavigate()

  // 퀴즈 데이터 (세션 로드 후 생성)
  const [quizData, setQuizData] = useState(null)
  const [isLoadingQuiz, setIsLoadingQuiz] = useState(true)
  const [quizId, setQuizId] = useState(null) // 서버에 저장된 퀴즈 ID

  // 퀴즈 상태
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [selectedAnswer, setSelectedAnswer] = useState(null)
  const [isAnswerChecked, setIsAnswerChecked] = useState(false)
  const [answers, setAnswers] = useState([])
  const [showResult, setShowResult] = useState(false)
  const [responseTimes, setResponseTimes] = useState([])
  const [questionStartTime, setQuestionStartTime] = useState(Date.now())

  // 오디오 상태
  const [isPlaying, setIsPlaying] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [playCount, setPlayCount] = useState(0)
  const audioRef = useRef(null)

  const quiz = quizData?.questions?.[currentQuestion]
  const totalQuestions = quizData?.questions?.length || 0
  const correctAnswers = answers.filter(a => a).length

  // 컴포넌트 마운트 시 저장된 퀴즈 로드 또는 새 퀴즈 생성
  useEffect(() => {
    resetAudioAbort()

    const initQuiz = async () => {
      try {
        // 1. 먼저 서버에 저장된 pending 퀴즈 확인
        console.log('[MorningQuiz] Checking for pending quiz...')
        const pendingResult = await getPendingQuiz()

        if (pendingResult?.quiz && pendingResult.quiz.questions?.length > 0) {
          // 저장된 퀴즈가 있으면 사용
          console.log('[MorningQuiz] Found pending quiz:', pendingResult.quiz.quizId)
          setQuizId(pendingResult.quiz.quizId)
          setQuizData({
            questions: pendingResult.quiz.questions,
            metadata: {
              source: pendingResult.quiz.source || 'saved',
              isToday: pendingResult.isToday,
              createdAt: pendingResult.quiz.createdAt
            }
          })
          setIsLoadingQuiz(false)
          return
        }

        console.log('[MorningQuiz] No pending quiz, generating new one...')

        // 2. 저장된 퀴즈 없으면 새로 생성
        // 먼저 최근 세션에서 대화 메시지 로드
        await loadRecentCorrections()
        console.log('[MorningQuiz] Messages loaded')

        // 대화 기반 퀴즈 생성 (비동기)
        const quiz = await buildPersonalizedQuiz()
        setQuizData(quiz)
        console.log('[MorningQuiz] Quiz generated, source:', quiz.metadata?.source)
      } catch (error) {
        console.log('[MorningQuiz] Using default questions:', error.message)
        // 에러 시 기본 퀴즈 (동기)
        const defaultQuiz = {
          questions: generateListeningQuizQuestions(),
          metadata: { source: 'default' }
        }
        setQuizData(defaultQuiz)
      } finally {
        setIsLoadingQuiz(false)
      }
    }

    initQuiz()
  }, [])

  // 오디오 재생
  const handlePlayAudio = async () => {
    if (isLoading) return

    haptic.light()

    if (isPlaying && audioRef.current) {
      audioRef.current.pause()
      setIsPlaying(false)
      return
    }

    const correctAnswer = quiz.options[quiz.correctIndex]

    try {
      setIsLoading(true)
      setIsPlaying(true)
      setPlayCount(prev => prev + 1)

      const ttsResponse = await textToSpeech(correctAnswer)

      if (ttsResponse?.audio) {
        await playAudioBase64(ttsResponse.audio, audioRef)
        setIsPlaying(false)
      } else {
        await speakWithBrowserTTS(correctAnswer)
        setIsPlaying(false)
      }
    } catch (error) {
      console.error('TTS Error:', error)
      try {
        await speakWithBrowserTTS(correctAnswer)
      } catch (e) {
        console.error('Browser TTS also failed:', e)
      }
      setIsPlaying(false)
    } finally {
      setIsLoading(false)
    }
  }

  // 답 선택
  const handleSelectAnswer = (index) => {
    if (isAnswerChecked) return
    haptic.selection()
    setSelectedAnswer(index)
  }

  // 정답 확인
  const handleCheckAnswer = () => {
    if (selectedAnswer === null) return

    haptic.medium()
    setIsAnswerChecked(true)

    const responseTime = Date.now() - questionStartTime
    setResponseTimes(prev => [...prev, responseTime])

    const isCorrect = selectedAnswer === quiz.correctIndex
    setAnswers(prev => [...prev, isCorrect])

    if (isCorrect) {
      haptic.success()
    } else {
      haptic.error()
    }
  }

  // 다음 문제
  const handleNextQuestion = () => {
    haptic.light()

    if (audioRef.current) {
      audioRef.current.pause()
      setIsPlaying(false)
    }

    if (currentQuestion < totalQuestions - 1) {
      setCurrentQuestion(prev => prev + 1)
      setSelectedAnswer(null)
      setIsAnswerChecked(false)
      setPlayCount(0)
      setQuestionStartTime(Date.now())
    } else {
      setShowResult(true)
    }
  }

  // 본 수업 시작
  const handleStartLesson = () => {
    haptic.medium()
    const autoCallSettings = generateCallSettingsFromQuiz()

    navigate('/call', {
      state: {
        mode: 'main',
        fromQuiz: true,
        quizScore: correctAnswers,
        totalQuestions: totalQuestions,
        learningCycleSettings: autoCallSettings,
        focusAreas: autoCallSettings.focus_areas,
        focusIntensity: autoCallSettings.focus_intensity
      }
    })
  }

  // 다시 풀기
  const handleRetry = () => {
    haptic.medium()
    setCurrentQuestion(0)
    setSelectedAnswer(null)
    setIsAnswerChecked(false)
    setAnswers([])
    setShowResult(false)
    setPlayCount(0)
    setResponseTimes([])
    setQuestionStartTime(Date.now())
  }

  // 뒤로가기
  const handleBack = () => {
    haptic.light()
    navigate(-1)
  }

  // 결과 점수
  const scorePercent = totalQuestions > 0
    ? Math.round((correctAnswers / totalQuestions) * 100)
    : 0

  // 학습 세션 저장 (로컬 + 서버)
  useEffect(() => {
    if (showResult && totalQuestions > 0 && quizData?.questions) {
      // 로컬 저장 (learningCycle용)
      saveQuizResultLocal({
        questions: quizData.questions,
        correct_answers: answers,
        correct_count: correctAnswers,
        total_count: totalQuestions,
        total_accuracy: scorePercent,
        response_times: responseTimes,
        avg_response_time: responseTimes.length > 0
          ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
          : 0
      })

      // 서버에 저장된 퀴즈인 경우, 결과도 서버에 저장
      if (quizId) {
        // 틀린 문제 인덱스 계산
        const wrongIndices = answers
          .map((isCorrect, idx) => isCorrect ? -1 : idx)
          .filter(idx => idx !== -1)

        saveQuizResultToServer(quizId, correctAnswers, totalQuestions, wrongIndices)
          .then(() => console.log('[MorningQuiz] Quiz result saved to server'))
          .catch(err => console.error('[MorningQuiz] Failed to save result:', err))
      }
    }
  }, [showResult, scorePercent, totalQuestions, answers, correctAnswers, responseTimes, quizData, quizId])

  // 로딩 화면
  if (isLoadingQuiz || !quizData) {
    return (
      <div className="morning-quiz">
        <header className="mq-header">
          <button className="mq-back-btn" onClick={handleBack}>
            <ArrowLeft size={24} />
          </button>
          <h1>오늘의 영어 퀴즈</h1>
          <div className="mq-header-spacer" />
        </header>
        <div className="mq-content" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
          <div className="mq-loading-spinner" />
          <p style={{ marginLeft: 12, color: '#666' }}>퀴즈 준비 중...</p>
        </div>
      </div>
    )
  }

  // 결과 화면
  if (showResult) {
    return (
      <div className="morning-quiz">
        <header className="mq-header">
          <button className="mq-back-btn" onClick={handleBack}>
            <ArrowLeft size={24} />
          </button>
          <h1>퀴즈 결과</h1>
          <div className="mq-header-spacer" />
        </header>

        <div className="mq-result">
          <div className="mq-result-card">
            <div className="mq-result-emoji">
              {scorePercent >= 80 ? '🎉' : scorePercent >= 60 ? '👍' : '💪'}
            </div>
            <h2 className="mq-result-title">
              {totalQuestions}문제 중 {correctAnswers}개 정답!
            </h2>
            <div className="mq-result-bar">
              <div
                className="mq-result-fill"
                style={{ width: `${scorePercent}%` }}
              />
            </div>
            <p className="mq-result-percent">{scorePercent}%</p>
          </div>

          {answers.some((a, idx) => !a) && (
            <div className="mq-wrong-section">
              <h3>틀린 문제 복습</h3>
              {quizData.questions.map((q, index) => (
                !answers[index] && (
                  <div key={q.id} className="mq-wrong-card">
                    <div className="mq-wrong-header">
                      <span className="mq-wrong-badge">오답</span>
                      <span className="mq-wrong-number">Q{index + 1}</span>
                    </div>
                    <p className="mq-wrong-text">"{q.text}"</p>
                    <p className="mq-focus-tag">{q.focus}</p>
                  </div>
                )
              ))}
            </div>
          )}

          <div className="mq-result-actions">
            <button className="mq-start-btn" onClick={handleStartLesson}>
              본 수업 시작하기
            </button>
            <button className="mq-retry-btn" onClick={handleRetry}>
              다시 풀기
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="morning-quiz">
      {/* 헤더 */}
      <header className="mq-header">
        <button className="mq-back-btn" onClick={handleBack}>
          <ArrowLeft size={24} />
        </button>
        <h1>오늘의 영어 퀴즈</h1>
        <span className="mq-progress-text">{currentQuestion + 1}/{totalQuestions}</span>
      </header>

      {/* 진행률 바 */}
      <div className="mq-progress-bar">
        <div
          className="mq-progress-fill"
          style={{ width: `${((currentQuestion + 1) / totalQuestions) * 100}%` }}
        />
      </div>

      {/* 문제 영역 */}
      <div className="mq-content">
        <div className="mq-question-section">
          <span className="mq-question-badge">Q{currentQuestion + 1}</span>

          {/* 오디오 플레이어 */}
          <div className="mq-audio-player">
            <button
              className={`mq-play-btn ${isPlaying ? 'playing' : ''}`}
              onClick={handlePlayAudio}
              disabled={isLoading}
            >
              <Volume2 size={24} />
            </button>
            <div className="mq-audio-info">
              <span>듣기 {playCount > 0 ? `(${playCount}회 재생됨)` : ''}</span>
            </div>
          </div>

          <button className="mq-replay-btn" onClick={handlePlayAudio} disabled={isLoading}>
            <RotateCcw size={16} />
            다시 듣기
          </button>

          <p className="mq-question-text">{quiz.question}</p>
        </div>

        {/* 보기 영역 */}
        <div className="mq-options-section">
          {quiz.options.map((option, index) => {
            let optionClass = 'mq-option-btn'

            if (isAnswerChecked) {
              if (index === quiz.correctIndex) {
                optionClass += ' correct'
              } else if (index === selectedAnswer && selectedAnswer !== quiz.correctIndex) {
                optionClass += ' wrong'
              }
            } else if (selectedAnswer === index) {
              optionClass += ' selected'
            }

            return (
              <button
                key={index}
                className={optionClass}
                onClick={() => handleSelectAnswer(index)}
                disabled={isAnswerChecked}
              >
                <span className="mq-option-number">{index + 1}</span>
                <span className="mq-option-text">{option}</span>
                {isAnswerChecked && index === quiz.correctIndex && (
                  <CheckCircle size={20} className="mq-option-icon correct" />
                )}
                {isAnswerChecked && index === selectedAnswer && selectedAnswer !== quiz.correctIndex && (
                  <XCircle size={20} className="mq-option-icon wrong" />
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* 하단 버튼 */}
      <div className="mq-footer">
        {!isAnswerChecked ? (
          <button
            className="mq-action-btn mq-check-btn"
            onClick={handleCheckAnswer}
            disabled={selectedAnswer === null}
          >
            정답 확인
          </button>
        ) : (
          <button
            className="mq-action-btn mq-next-btn"
            onClick={handleNextQuestion}
          >
            {currentQuestion < totalQuestions - 1 ? '다음 문제' : '결과 보기'}
          </button>
        )}
      </div>
    </div>
  )
}

export default MorningQuiz
