/**
 * @file CallPreview.jsx
 * @description 통화 전 예습 페이지 - 이전 대화 기반 개인화된 복습 콘텐츠
 *
 * 콘텐츠는 Home.jsx에서 백그라운드로 미리 로드됨 (스피너 없음)
 */

import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Volume2,
  BookOpen,
  MessageCircle,
  Lightbulb,
  Play,
  RefreshCw,
  Sparkles
} from 'lucide-react'
import { PRECALL_PREVIEW_TOPICS, PRESETS } from '../constants'
import { useUserSettings } from '../context'
import { haptic } from '../utils/capacitor'
import { textToSpeech } from '../utils/api'
import {
  getCachedContent,
  hasValidCache,
  preloadPersonalizedContent,
  invalidateCache
} from '../utils/previewContent'
import './CallPreview.css'

// 설정에서 주제 결정 (정적 헬퍼)
function getTopicFromSettingsStatic(settings) {
  if (settings?.preset) {
    const preset = PRESETS.find(p => p.id === settings.preset)
    if (preset && PRECALL_PREVIEW_TOPICS[preset.id]) {
      return preset.id
    }
  }
  if (settings?.topic && PRECALL_PREVIEW_TOPICS[settings.topic]) {
    return settings.topic
  }
  return 'daily'
}

function CallPreview() {
  const navigate = useNavigate()
  const { settings } = useUserSettings()
  const [playingIndex, setPlayingIndex] = useState(null)
  const [expandedSection, setExpandedSection] = useState('expressions')

  // 캐시된 콘텐츠 즉시 확인 (스피너 없음)
  const getInitialContent = () => {
    const cached = getCachedContent()
    if (cached && cached.expressions?.length > 0) {
      return { content: cached, isPersonalized: true, isLoading: false }
    }
    // 캐시가 없으면 기본 콘텐츠로 즉시 표시
    const topic = getTopicFromSettingsStatic(settings)
    return {
      content: PRECALL_PREVIEW_TOPICS[topic] || PRECALL_PREVIEW_TOPICS.daily,
      isPersonalized: false,
      isLoading: false
    }
  }

  const initial = getInitialContent()
  const [content, setContent] = useState(initial.content)
  const [isPersonalized, setIsPersonalized] = useState(initial.isPersonalized)
  const [isLoading, setIsLoading] = useState(false) // 기본적으로 로딩 없음

  // 캐시가 없으면 백그라운드에서 로드 (화면은 이미 표시됨)
  useEffect(() => {
    if (!hasValidCache()) {
      preloadPersonalizedContent().then(personalizedContent => {
        if (personalizedContent && personalizedContent.expressions?.length > 0) {
          setContent(personalizedContent)
          setIsPersonalized(true)
        }
      }).catch(err => {
        console.log('[CallPreview] Background load failed:', err.message)
      })
    }
  }, [])

  // 프리셋에서 주제 결정
  const getTopicFromSettings = () => getTopicFromSettingsStatic(settings)

  // TTS 재생
  const handlePlayPhrase = async (phrase, index) => {
    if (playingIndex !== null) return

    setPlayingIndex(index)
    haptic.light()

    try {
      const response = await textToSpeech(phrase, {
        voice: settings.voiceId || 'default',
        speed: settings.speed === 'slow' ? 0.8 : 1.0
      })

      if (response.audioUrl) {
        const audio = new Audio(response.audioUrl)
        audio.onended = () => setPlayingIndex(null)
        audio.onerror = () => setPlayingIndex(null)
        await audio.play()
      } else if (response.audio) {
        const audio = new Audio(`data:audio/mpeg;base64,${response.audio}`)
        audio.onended = () => setPlayingIndex(null)
        audio.onerror = () => setPlayingIndex(null)
        await audio.play()
      } else {
        setPlayingIndex(null)
      }
    } catch (err) {
      console.error('[CallPreview] TTS error:', err)
      setPlayingIndex(null)
    }
  }

  // 새로고침 (캐시 무효화 후 다시 로드)
  const handleRefresh = async () => {
    haptic.light()
    invalidateCache()
    setIsLoading(true)

    try {
      const personalizedContent = await preloadPersonalizedContent()
      if (personalizedContent && personalizedContent.expressions?.length > 0) {
        setContent(personalizedContent)
        setIsPersonalized(true)
      } else {
        const topic = getTopicFromSettings()
        const staticContent = PRECALL_PREVIEW_TOPICS[topic] || PRECALL_PREVIEW_TOPICS.daily
        setContent(staticContent)
        setIsPersonalized(false)
      }
    } catch (err) {
      console.error('[CallPreview] Refresh error:', err)
    }

    setIsLoading(false)
  }

  // 통화 시작
  const handleStartCall = () => {
    haptic.medium()
    navigate('/call')
  }

  // 건너뛰기 (홈으로)
  const handleSkip = () => {
    haptic.light()
    navigate('/')
  }

  // 뒤로가기
  const handleBack = () => {
    haptic.light()
    navigate(-1)
  }

  // 섹션 토글
  const toggleSection = (section) => {
    haptic.selection()
    setExpandedSection(expandedSection === section ? null : section)
  }

  // 로딩 중
  if (isLoading) {
    return (
      <div className="call-preview">
        <header className="preview-header">
          <button className="back-btn" onClick={handleBack}>
            <ArrowLeft size={24} />
          </button>
          <h1>예습 준비 중...</h1>
          <div className="header-spacer" />
        </header>
        <main className="preview-content">
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p>이전 대화를 분석하고 있어요</p>
          </div>
        </main>
      </div>
    )
  }

  // 콘텐츠가 없으면 기본값
  if (!content) {
    const topic = getTopicFromSettings()
    const fallbackContent = PRECALL_PREVIEW_TOPICS[topic] || PRECALL_PREVIEW_TOPICS.daily
    return renderPreview(fallbackContent, false)
  }

  return renderPreview(content, isPersonalized)

  function renderPreview(previewContent, personalized) {
    return (
      <div className="call-preview">
        {/* Header */}
        <header className="preview-header">
          <button className="back-btn" onClick={handleBack}>
            <ArrowLeft size={24} />
          </button>
          <h1>
            {personalized ? (
              <span className="personalized-title">
                <Sparkles size={16} />
                나의 예습
              </span>
            ) : (
              `${previewContent.label} 예습`
            )}
          </h1>
          <button className="refresh-btn" onClick={handleRefresh}>
            <RefreshCw size={20} />
          </button>
        </header>

        {/* Personalized Badge */}
        {personalized && (
          <div className="personalized-badge">
            <Sparkles size={14} />
            <span>이전 대화에서 교정받은 표현들이에요</span>
          </div>
        )}

        {/* Main Content */}
        <main className="preview-content">
          {/* 핵심 표현 섹션 */}
          <section className={`preview-section ${expandedSection === 'expressions' ? 'expanded' : ''}`}>
            <div className="section-header" onClick={() => toggleSection('expressions')}>
              <div className="section-title-row">
                <BookOpen size={20} className="section-icon" />
                <h2>{personalized ? '교정받은 표현' : '오늘의 핵심 표현'}</h2>
              </div>
              <span className="section-count">{previewContent.expressions?.length || 0}개</span>
            </div>

            {expandedSection === 'expressions' && previewContent.expressions && (
              <div className="section-content">
                {previewContent.expressions.map((exp, index) => (
                  <div key={index} className={`expression-card ${exp.isCorrection ? 'is-correction' : ''}`}>
                    <div className="expression-main">
                      {exp.original && exp.isCorrection && (
                        <p className="original-phrase">
                          <del>{exp.original}</del>
                        </p>
                      )}
                      <p className="phrase">"{exp.phrase}"</p>
                      <p className="translation">{exp.translation}</p>
                    </div>
                    <button
                      className={`play-btn ${playingIndex === index ? 'playing' : ''}`}
                      onClick={() => handlePlayPhrase(exp.phrase, index)}
                      disabled={playingIndex !== null}
                    >
                      <Volume2 size={18} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 어휘 섹션 */}
          {previewContent.vocabulary && previewContent.vocabulary.length > 0 && (
            <section className={`preview-section ${expandedSection === 'vocabulary' ? 'expanded' : ''}`}>
              <div className="section-header" onClick={() => toggleSection('vocabulary')}>
                <div className="section-title-row">
                  <Lightbulb size={20} className="section-icon" />
                  <h2>알아두면 좋은 단어</h2>
                </div>
                <span className="section-count">{previewContent.vocabulary.length}개</span>
              </div>

              {expandedSection === 'vocabulary' && (
                <div className="section-content">
                  <div className="vocab-grid">
                    {previewContent.vocabulary.map((vocab, index) => (
                      <div key={index} className="vocab-card">
                        <div className="vocab-header">
                          <span className="vocab-word">{vocab.word}</span>
                          <button
                            className="play-btn-small"
                            onClick={() => handlePlayPhrase(vocab.word, `vocab-${index}`)}
                            disabled={playingIndex !== null}
                          >
                            <Volume2 size={14} />
                          </button>
                        </div>
                        <span className="vocab-meaning">{vocab.meaning}</span>
                        {vocab.example && (
                          <p className="vocab-example">"{vocab.example}"</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* 예시 대화 섹션 */}
          {previewContent.sampleDialogue && previewContent.sampleDialogue.length > 0 && (
            <section className={`preview-section ${expandedSection === 'dialogue' ? 'expanded' : ''}`}>
              <div className="section-header" onClick={() => toggleSection('dialogue')}>
                <div className="section-title-row">
                  <MessageCircle size={20} className="section-icon" />
                  <h2>{personalized ? '이전 대화 예시' : '예시 대화'}</h2>
                </div>
                <span className="section-count">{previewContent.sampleDialogue.length}턴</span>
              </div>

              {expandedSection === 'dialogue' && (
                <div className="section-content">
                  <div className="dialogue-container">
                    {previewContent.sampleDialogue.map((line, index) => (
                      <div key={index} className={`dialogue-line ${line.role}`}>
                        <span className="dialogue-role">
                          {line.role === 'tutor' ? '🎓 튜터' : '👤 나'}
                        </span>
                        <p className="dialogue-text">"{line.text}"</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* 팁 섹션 */}
          {previewContent.tips && previewContent.tips.length > 0 && (
            <section className="tips-section">
              <h3>💡 {personalized ? '복습 팁' : '오늘의 팁'}</h3>
              <ul className="tips-list">
                {previewContent.tips.map((tip, index) => (
                  <li key={index}>{tip}</li>
                ))}
              </ul>
            </section>
          )}
        </main>

        {/* Footer Buttons */}
        <footer className="preview-footer">
          <button className="skip-btn" onClick={handleSkip}>
            나중에 할게요
          </button>
          <button className="start-btn" onClick={handleStartCall}>
            <Play size={20} />
            <span>통화 시작하기</span>
          </button>
        </footer>
      </div>
    )
  }
}

export default CallPreview
