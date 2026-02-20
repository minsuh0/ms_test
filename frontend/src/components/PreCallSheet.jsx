/**
 * @file components/PreCallSheet.jsx
 * @description 전화 전 간단 설정 시트 - 대화 시간, 오늘 집중할 영역 선택
 */

import { useState, useEffect } from 'react'
import { X, Clock, Target, BookOpen, Library, Volume2, Zap, MessageSquare, Ban, Edit3 } from 'lucide-react'
import { DURATIONS, SPEECH_STRUCTURES } from '../constants'
import { useUserSettings } from '../context'
import { haptic } from '../utils/capacitor'
import './PreCallSheet.css'

// 집중 영역 옵션 (간소화된 버전)
const FOCUS_OPTIONS = [
  { id: null, label: '없음', description: '특별한 집중 없이 자유롭게', icon: Ban, color: '#999' },
  { id: 'grammar', label: '문법', description: '정확한 문법 사용', icon: BookOpen, color: '#3b82f6' },
  { id: 'vocabulary', label: '어휘', description: '다양한 단어 활용', icon: Library, color: '#8b5cf6' },
  { id: 'pronunciation', label: '발음', description: '자연스러운 발음', icon: Volume2, color: '#f59e0b' },
  { id: 'fluency', label: '유창성', description: '막힘없는 대화', icon: Zap, color: '#22c55e' },
]

function PreCallSheet({ isOpen, onClose, onStartCall }) {
  const { settings, updateSettings } = useUserSettings()

  // 기본값: 5분, 집중 영역 없음, 발화 구조 가이드 OFF
  const [duration, setDuration] = useState('5')
  const [focusArea, setFocusArea] = useState(null)
  const [speechGuideEnabled, setSpeechGuideEnabled] = useState(false)
  const [speechStructureType, setSpeechStructureType] = useState('bpr')
  const [customMessage, setCustomMessage] = useState('')
  const [isClosing, setIsClosing] = useState(false)

  // 시트가 열릴 때 저장된 설정 로드
  useEffect(() => {
    if (isOpen) {
      if (settings.duration) setDuration(settings.duration)
      if (settings.correctionFocus !== undefined) setFocusArea(settings.correctionFocus)
      if (settings.speechStructureGuide !== undefined) setSpeechGuideEnabled(settings.speechStructureGuide)
      if (settings.speechStructureType) setSpeechStructureType(settings.speechStructureType)
      // customMessage는 1회성이므로 매번 초기화
      setCustomMessage('')
    }
  }, [isOpen, settings])

  const handleDurationSelect = (id) => {
    haptic.selection()
    setDuration(id)
  }

  const handleFocusSelect = (id) => {
    haptic.selection()
    setFocusArea(id)
  }

  const handleSpeechGuideToggle = () => {
    haptic.selection()
    setSpeechGuideEnabled(!speechGuideEnabled)
  }

  const handleSpeechStructureSelect = (id) => {
    haptic.selection()
    setSpeechStructureType(id)
  }

  const handleStartCall = () => {
    haptic.success()

    // 설정 저장 (customMessage는 1회성이므로 저장하지 않음)
    updateSettings({
      duration,
      correctionFocus: focusArea,
      speechStructureGuide: speechGuideEnabled,
      speechStructureType: speechGuideEnabled ? speechStructureType : null,
    })

    // 콜백 실행
    if (onStartCall) {
      onStartCall({ duration, focusArea, speechGuideEnabled, speechStructureType, customMessage: customMessage.trim() })
    }
  }

  // 닫기 핸들러 (애니메이션 적용)
  const handleClose = () => {
    setIsClosing(true)
    setTimeout(() => {
      setIsClosing(false)
      onClose()
    }, 200)
  }

  if (!isOpen && !isClosing) return null

  return (
    <div className={`precall-sheet-overlay ${isClosing ? 'closing' : ''}`} onClick={handleClose}>
      <div className={`precall-sheet ${isClosing ? 'closing' : ''}`} onClick={(e) => e.stopPropagation()}>
        {/* 핸들바 */}
        <div className="sheet-handle" />

        {/* 헤더 */}
        <div className="sheet-header">
          <h2>전화 전 설정</h2>
          <button className="sheet-close-btn" onClick={handleClose}>
            <X size={20} color="#999" />
          </button>
        </div>

        {/* 대화 시간 */}
        <section className="sheet-section">
          <div className="section-label">
            <Clock size={16} />
            <span>대화 시간</span>
          </div>
          <div className="duration-options">
            {DURATIONS.map((item) => (
              <button
                key={item.id}
                className={`duration-btn ${duration === item.id ? 'selected' : ''}`}
                onClick={() => handleDurationSelect(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="section-hint">종료 5분 전에 연장할 수 있어요</p>
        </section>

        {/* 오늘 집중할 영역 */}
        <section className="sheet-section">
          <div className="section-label">
            <Target size={16} />
            <span>오늘 집중할 영역</span>
          </div>
          <div className="focus-options">
            {FOCUS_OPTIONS.map((item) => {
              const IconComponent = item.icon
              const isSelected = focusArea === item.id

              return (
                <button
                  key={item.id || 'none'}
                  className={`focus-btn ${isSelected ? 'selected' : ''}`}
                  style={isSelected && item.color ? { '--focus-color': item.color } : {}}
                  onClick={() => handleFocusSelect(item.id)}
                >
                  <div className="focus-icon">
                    <IconComponent size={18} color={isSelected ? item.color : '#999'} />
                  </div>
                  <span className="focus-label">{item.label}</span>
                </button>
              )
            })}
          </div>
        </section>

        {/* 발화 구조 가이드 */}
        <section className="sheet-section">
          <div className="section-label-row">
            <div className="section-label">
              <MessageSquare size={16} />
              <span>발화 구조 가이드</span>
            </div>
            <button
              className={`toggle-switch ${speechGuideEnabled ? 'active' : ''}`}
              onClick={handleSpeechGuideToggle}
            >
              <span className="toggle-thumb" />
            </button>
          </div>
          <p className="section-hint">대화할 때 구조를 따라 말할 수 있도록 도와드려요</p>

          {speechGuideEnabled && (
            <div className="structure-options">
              {SPEECH_STRUCTURES.map((item) => (
                <button
                  key={item.id}
                  className={`structure-btn ${speechStructureType === item.id ? 'selected' : ''}`}
                  onClick={() => handleSpeechStructureSelect(item.id)}
                >
                  <span className="structure-label">{item.label}</span>
                  <span className="structure-steps">
                    {item.steps.map(s => s.label).join(' → ')}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* 맞춤형 대화 설정 */}
        <section className="sheet-section custom-message-section">
          <div className="section-label">
            <Edit3 size={16} />
            <span>맞춤형 대화 설정</span>
            <span className="optional-badge">선택</span>
          </div>
          <textarea
            className="custom-message-input"
            placeholder="AI 튜터에게 전달할 대화 주제, 방식, 또는 요청 사항을 자유롭게 작성해주세요. (예: 오늘은 여행 관련 표현을 연습하고 싶어요)"
            value={customMessage}
            onChange={(e) => setCustomMessage(e.target.value)}
            rows={3}
          />
        </section>

        {/* 전화 시작 버튼 */}
        <div className="sheet-footer">
          <button className="start-call-btn" onClick={handleStartCall}>
            전화 시작
          </button>
        </div>
      </div>
    </div>
  )
}

export default PreCallSheet
