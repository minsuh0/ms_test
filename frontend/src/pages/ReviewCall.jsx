/**
 * @file pages/ReviewCall.jsx
 * @description 복습 페이지 - 플래시카드 형식
 */

import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, RotateCcw, Check, X, Trophy } from 'lucide-react'
import { haptic } from '../utils/capacitor'
import { loadRecentCorrections } from '../utils/learningCycle'
import { getFromStorage } from '../utils/helpers'
import './ReviewCall.css'

function ReviewCall() {
  const navigate = useNavigate()

  const [cards, setCards] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isFlipped, setIsFlipped] = useState(false)
  const [results, setResults] = useState({ known: 0, unknown: 0 })
  const [isComplete, setIsComplete] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  // 카드 데이터 로드
  useEffect(() => {
    const loadCards = async () => {
      setIsLoading(true)
      try {
        await loadRecentCorrections()
        const cached = getFromStorage('quiz_corrections_cache', null)

        if (cached?.corrections?.length > 0) {
          const flashcards = cached.corrections
            .filter(c => c.original || c.wrong || c.corrected)
            .map((c, idx) => ({
              id: idx,
              front: c.corrected || c.correct || '',
              back: c.original || c.wrong || '',
              explanation: c.explanation || '이 표현을 기억해두세요.',
            }))
            .slice(0, 10)

          if (flashcards.length > 0) {
            setCards(flashcards)
          } else {
            setCards(DEFAULT_CARDS)
          }
        } else {
          setCards(DEFAULT_CARDS)
        }
      } catch (error) {
        console.log('[ReviewCall] Using default cards:', error.message)
        setCards(DEFAULT_CARDS)
      } finally {
        setIsLoading(false)
      }
    }

    loadCards()
  }, [])

  // 기본 카드 데이터
  const DEFAULT_CARDS = [
    {
      id: 1,
      front: "She doesn't like coffee.",
      back: "She don't like coffee.",
      explanation: "3인칭 단수 주어에는 doesn't를 사용합니다."
    },
    {
      id: 2,
      front: "I have been working here for five years.",
      back: "I am working here for five years.",
      explanation: "기간을 나타낼 때는 현재완료 진행형을 사용합니다."
    },
    {
      id: 3,
      front: "I agree with you.",
      back: "I am agree with you.",
      explanation: "agree는 동사이므로 be동사 없이 사용합니다."
    }
  ]

  const currentCard = cards[currentIndex]
  const totalCards = cards.length
  const progress = totalCards > 0 ? ((currentIndex) / totalCards) * 100 : 0

  // 카드 뒤집기
  const handleFlip = () => {
    haptic.light()
    setIsFlipped(!isFlipped)
  }

  // 알아요 버튼
  const handleKnown = () => {
    haptic.success()
    setResults(prev => ({ ...prev, known: prev.known + 1 }))
    goToNext()
  }

  // 몰라요 버튼
  const handleUnknown = () => {
    haptic.light()
    setResults(prev => ({ ...prev, unknown: prev.unknown + 1 }))
    goToNext()
  }

  // 다음 카드로
  const goToNext = () => {
    setIsFlipped(false)
    if (currentIndex < totalCards - 1) {
      setTimeout(() => {
        setCurrentIndex(prev => prev + 1)
      }, 200)
    } else {
      setIsComplete(true)
    }
  }

  // 다시 시작
  const handleRestart = () => {
    haptic.medium()
    setCurrentIndex(0)
    setIsFlipped(false)
    setResults({ known: 0, unknown: 0 })
    setIsComplete(false)
  }

  // 뒤로가기
  const handleBack = () => {
    haptic.light()
    navigate('/', { state: { activeTab: 'call' } })
  }

  // 로딩 중
  if (isLoading) {
    return (
      <div className="review-call">
        <header className="rc-header">
          <button className="rc-back-btn" onClick={handleBack}>
            <ArrowLeft size={24} />
          </button>
          <h1>복습</h1>
          <div className="rc-header-spacer" />
        </header>
        <div className="rc-loading">
          <p>카드를 불러오는 중...</p>
        </div>
      </div>
    )
  }

  // 완료 화면
  if (isComplete) {
    const percentage = totalCards > 0 ? Math.round((results.known / totalCards) * 100) : 0

    return (
      <div className="review-call">
        <header className="rc-header">
          <button className="rc-back-btn" onClick={handleBack}>
            <ArrowLeft size={24} />
          </button>
          <h1>복습 완료</h1>
          <div className="rc-header-spacer" />
        </header>

        <div className="rc-complete">
          <div className="rc-complete-icon">
            <Trophy size={40} />
          </div>
          <h2>잘했어요!</h2>
          <p className="rc-complete-stats">
            {totalCards}개 중 <strong>{results.known}개</strong> 기억
          </p>
          <div className="rc-complete-percentage">
            <span className="rc-percentage-num">{percentage}%</span>
          </div>

          <div className="rc-complete-actions">
            <button className="rc-restart-btn" onClick={handleRestart}>
              <RotateCcw size={18} />
              다시 하기
            </button>
            <button className="rc-done-btn" onClick={handleBack}>
              완료
            </button>
          </div>
        </div>
      </div>
    )
  }

  // 플래시카드 화면
  return (
    <div className="review-call">
      <header className="rc-header">
        <button className="rc-back-btn" onClick={handleBack}>
          <ArrowLeft size={24} />
        </button>
        <h1>복습</h1>
        <span className="rc-counter">{currentIndex + 1}/{totalCards}</span>
      </header>

      {/* 진행 바 */}
      <div className="rc-progress-bar">
        <div className="rc-progress-fill" style={{ width: `${progress}%` }} />
      </div>

      {/* 플래시카드 */}
      <div className="rc-card-area">
        <div
          className={`rc-flashcard ${isFlipped ? 'flipped' : ''}`}
          onClick={handleFlip}
        >
          <div className="rc-card-inner">
            {/* 앞면 - 올바른 표현 */}
            <div className="rc-card-front">
              <span className="rc-card-label">올바른 표현</span>
              <p className="rc-card-text">{currentCard?.front}</p>
              <span className="rc-card-hint">탭하여 뒤집기</span>
            </div>

            {/* 뒷면 - 틀린 표현 + 설명 */}
            <div className="rc-card-back">
              <span className="rc-card-label">원래 표현</span>
              <p className="rc-card-text-back">{currentCard?.back}</p>
              <div className="rc-card-divider" />
              <p className="rc-card-explanation">{currentCard?.explanation}</p>
            </div>
          </div>
        </div>
      </div>

      {/* 버튼 영역 */}
      <div className="rc-action-area">
        <button className="rc-unknown-btn" onClick={handleUnknown}>
          <X size={24} />
          <span>몰라요</span>
        </button>
        <button className="rc-known-btn" onClick={handleKnown}>
          <Check size={24} />
          <span>알아요</span>
        </button>
      </div>
    </div>
  )
}

export default ReviewCall
