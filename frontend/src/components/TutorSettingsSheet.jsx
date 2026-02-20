/**
 * @file components/TutorSettingsSheet.jsx
 * @description 튜터 설정 바텀 시트 모달 (레퍼런스 UI 반영)
 */

import { useState, useEffect, useRef } from 'react'
import { X, Check, Plus } from 'lucide-react'
import { TUTORS, DIFFICULTIES, SPEEDS, ACCENTS, CONVERSATION_STYLES, STORAGE_KEYS } from '../constants'
import { useUserSettings } from '../context'
import { haptic } from '../utils/capacitor'
import { getFromStorage, setToStorage } from '../utils/helpers'
import { getCustomTutor, deleteCustomTutor } from '../utils/api'
import CustomTutorModal from './CustomTutorModal'
import './TutorSettingsSheet.css'

function TutorSettingsSheet({ isOpen, onClose }) {
  const carouselRef = useRef(null)

  const { settings, updateSettings } = useUserSettings()

  const [selectedTutor, setSelectedTutor] = useState('gwen')
  const [difficulty, setDifficulty] = useState('easy')
  const [speed, setSpeed] = useState('normal')
  const [conversationStyle, setConversationStyle] = useState('teacher')
  const [currentPage, setCurrentPage] = useState(0)
  const [accentFilter, setAccentFilter] = useState('all')
  const [showCustomTutorModal, setShowCustomTutorModal] = useState(false)
  const [customTutor, setCustomTutor] = useState(null)
  const [showToast, setShowToast] = useState(false)
  const [isClosing, setIsClosing] = useState(false)

  useEffect(() => {
    if (isOpen) {
      if (settings.tutor) setSelectedTutor(settings.tutor)
      if (settings.difficulty) setDifficulty(settings.difficulty)
      if (settings.speed) setSpeed(settings.speed)
      if (settings.conversationStyle) setConversationStyle(settings.conversationStyle)

      const loadCustomTutor = async () => {
        try {
          const response = await getCustomTutor()
          if (response.success && response.tutor) {
            setCustomTutor(response.tutor)
            setToStorage(STORAGE_KEYS.CUSTOM_TUTOR, response.tutor)
            return
          }
        } catch (err) {
          console.warn('[TutorSheet] Server load failed:', err)
        }
        const savedCustomTutor = getFromStorage(STORAGE_KEYS.CUSTOM_TUTOR, null)
        if (savedCustomTutor) {
          setCustomTutor(savedCustomTutor)
        }
      }
      loadCustomTutor()

      const tutorIndex = TUTORS.findIndex(t => t.id === (settings.tutor || 'gwen'))
      if (tutorIndex >= 0) {
        setCurrentPage(tutorIndex)
        setTimeout(() => scrollToTutor(tutorIndex, false), 100)
      }
    }
  }, [isOpen])

  const allTutors = customTutor ? [customTutor, ...TUTORS] : TUTORS
  const filteredTutors = accentFilter === 'all'
    ? allTutors
    : allTutors.filter(t => t.accent === accentFilter)

  const handleClose = () => {
    haptic.light()
    setIsClosing(true)
    setTimeout(() => {
      setIsClosing(false)
      onClose()
    }, 250)
  }

  const handleSave = () => {
    haptic.success()

    let tutor
    if (selectedTutor === 'custom-tutor' && customTutor) {
      tutor = customTutor
    } else {
      tutor = TUTORS.find(t => t.id === selectedTutor) || TUTORS[0]
    }

    const autoSettings = {
      speechStructureGuide: difficulty === 'easy',
      speechStructureType: 'bpr',
      answerHintsEnabled: difficulty === 'easy',
      precallPreviewEnabled: true,
    }

    updateSettings({
      tutor: selectedTutor,
      tutorId: selectedTutor,
      tutorName: tutor.name,
      tutorImage: tutor.image,
      accent: tutor.accent,
      gender: tutor.gender,
      conversationStyle,
      isCustomTutor: tutor.isCustom || false,
      personalityTags: tutor.tags || [],
      difficulty,
      speed,
      ...autoSettings,
    })

    // 바로 닫기
    handleClose()
  }

  const handleCustomTutorSave = (tutorData) => {
    setCustomTutor(tutorData)
    setSelectedTutor(tutorData.id)
    setCurrentPage(0)
    setTimeout(() => {
      if (carouselRef.current) {
        carouselRef.current.scrollTo({ left: 0, behavior: 'smooth' })
      }
    }, 100)
  }

  const handleCustomTutorDelete = () => {
    setCustomTutor(null)
    setSelectedTutor('gwen')
    setCurrentPage(0)
  }

  const handleScroll = () => {
    if (carouselRef.current) {
      const scrollLeft = carouselRef.current.scrollLeft
      const cardWidth = 140 + 12
      const page = Math.round(scrollLeft / cardWidth)
      setCurrentPage(page)
    }
  }

  const scrollToTutor = (index, smooth = true) => {
    haptic.selection()
    if (carouselRef.current) {
      const cardWidth = 140 + 12
      carouselRef.current.scrollTo({
        left: index * cardWidth,
        behavior: smooth ? 'smooth' : 'auto'
      })
    }
    const tutor = filteredTutors[index]
    if (tutor) {
      setSelectedTutor(tutor.id)
      setCurrentPage(index)
    }
  }

  const handleFilterChange = (accent) => {
    haptic.selection()
    setAccentFilter(accent)
    const filtered = accent === 'all' ? TUTORS : TUTORS.filter(t => t.accent === accent)
    if (filtered.length > 0) {
      setSelectedTutor(filtered[0].id)
      setCurrentPage(0)
      setTimeout(() => {
        if (carouselRef.current) {
          carouselRef.current.scrollTo({ left: 0, behavior: 'smooth' })
        }
      }, 100)
    }
  }

  const handleOptionSelect = (setter, value) => {
    haptic.selection()
    setter(value)
  }

  if (!isOpen && !isClosing) return null

  return (
    <div className={`tutor-sheet-overlay ${isClosing ? 'closing' : ''}`}>
      <div className="tutor-sheet-backdrop" onClick={handleClose} />

      <div className={`tutor-sheet ${isClosing ? 'closing' : ''}`}>
        {/* 드래그 핸들 */}
        <div className="tutor-sheet-handle">
          <div className="handle-bar" />
        </div>

        {/* 헤더 - 필터 타이틀 */}
        <div className="tutor-sheet-header">
          <button className="tutor-sheet-close" onClick={handleClose}>
            <X size={20} />
          </button>
          <h2>필터</h2>
          <div style={{ width: 32 }} />
        </div>

        {/* 컨텐츠 */}
        <div className="tutor-sheet-content">
          {/* 튜터 설정 섹션 */}
          <div className="sheet-section-header">
            <h3 className="sheet-section-main-title">튜터 설정</h3>
          </div>

          {/* 튜터 선택 */}
          <div className="sheet-subsection">
            <h4 className="sheet-subsection-title">튜터 선택</h4>

            {/* 악센트 필터 칩 */}
            <div className="sheet-filter-chips">
              <button
                className={`sheet-filter-chip ${accentFilter === 'all' ? 'active' : ''}`}
                onClick={() => handleFilterChange('all')}
              >
                전체
              </button>
              {ACCENTS.map((accent) => (
                <button
                  key={accent.id}
                  className={`sheet-filter-chip ${accentFilter === accent.id ? 'active' : ''}`}
                  onClick={() => handleFilterChange(accent.id)}
                >
                  {accent.label}
                </button>
              ))}
            </div>

            {/* 튜터 캐러셀 */}
            <div
              className="sheet-tutor-carousel"
              ref={carouselRef}
              onScroll={handleScroll}
            >
              {/* 나만의 튜터 만들기 카드 */}
              <div
                className="sheet-tutor-card create-card"
                onClick={() => {
                  haptic.medium()
                  setShowCustomTutorModal(true)
                }}
              >
                <div className="sheet-tutor-avatar create-avatar">
                  <Plus size={24} color="#999" />
                </div>
                <span className="sheet-tutor-meta">직접 만들기</span>
                <span className="sheet-tutor-name">나만의 튜터</span>
                <div className="sheet-tutor-tags">
                  <span className="sheet-tutor-tag">커스텀</span>
                </div>
              </div>

              {filteredTutors.map((tutor, index) => (
                <div
                  key={tutor.id}
                  className={`sheet-tutor-card ${selectedTutor === tutor.id ? 'selected' : ''}`}
                  onClick={() => {
                    if (tutor.isCustom) {
                      haptic.medium()
                      setSelectedTutor(tutor.id)
                      setShowCustomTutorModal(true)
                    } else {
                      scrollToTutor(index)
                    }
                  }}
                >
                  <div className="sheet-tutor-avatar">
                    {tutor.image ? (
                      <img src={tutor.image} alt={tutor.name} />
                    ) : (
                      <span>{tutor.name.charAt(0)}</span>
                    )}
                  </div>
                  <span className="sheet-tutor-meta">{tutor.nationality} {tutor.genderLabel}</span>
                  <span className="sheet-tutor-name">{tutor.name}</span>
                  <div className="sheet-tutor-tags">
                    {tutor.tags?.slice(0, 2).map(tag => (
                      <span key={tag} className="sheet-tutor-tag">{tag}</span>
                    ))}
                  </div>
                  {tutor.isCustom && <span className="sheet-custom-badge">MY</span>}
                </div>
              ))}
            </div>

            {/* 페이지 인디케이터 */}
            <div className="sheet-carousel-dots">
              {filteredTutors.map((_, index) => (
                <span
                  key={index}
                  className={`sheet-dot ${currentPage === index ? 'active' : ''}`}
                  onClick={() => scrollToTutor(index)}
                />
              ))}
            </div>
          </div>

          {/* 난이도 */}
          <div className="sheet-subsection">
            <h4 className="sheet-subsection-title">난이도</h4>
            <div className="sheet-difficulty-cards">
              {DIFFICULTIES.map((item) => (
                <button
                  key={item.id}
                  className={`sheet-difficulty-card ${difficulty === item.id ? 'selected' : ''}`}
                  onClick={() => handleOptionSelect(setDifficulty, item.id)}
                >
                  <div className="sheet-difficulty-header">
                    <span className="sheet-difficulty-label">{item.label}</span>
                    {difficulty === item.id && (
                      <span className="sheet-difficulty-check">
                        <Check size={16} />
                      </span>
                    )}
                  </div>
                  <p className="sheet-difficulty-desc">{item.description}</p>
                  <p className="sheet-difficulty-detail">{item.detail}</p>
                </button>
              ))}
            </div>
          </div>

          {/* 말하기 속도 */}
          <div className="sheet-subsection">
            <h4 className="sheet-subsection-title">말하기 속도</h4>
            <div className="sheet-option-row">
              {SPEEDS.map((item) => (
                <button
                  key={item.id}
                  className={`sheet-option-btn ${speed === item.id ? 'selected' : ''}`}
                  onClick={() => handleOptionSelect(setSpeed, item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* 대화 스타일 */}
          <div className="sheet-subsection">
            <h4 className="sheet-subsection-title">대화 스타일</h4>
            <div className="sheet-option-row">
              {CONVERSATION_STYLES.map((style) => (
                <button
                  key={style.id}
                  className={`sheet-option-btn ${conversationStyle === style.id ? 'selected' : ''}`}
                  onClick={() => handleOptionSelect(setConversationStyle, style.id)}
                >
                  {style.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 저장 버튼 */}
        <div className="tutor-sheet-footer">
          <button className="sheet-save-btn" onClick={handleSave}>
            저장
          </button>
        </div>

        {/* 저장 완료 토스트 */}
        {showToast && (
          <div className="sheet-save-toast">
            <Check size={18} />
            <span>저장완료</span>
          </div>
        )}
      </div>

      {/* 커스텀 튜터 모달 */}
      <CustomTutorModal
        isOpen={showCustomTutorModal}
        onClose={() => setShowCustomTutorModal(false)}
        onSave={handleCustomTutorSave}
        onDelete={handleCustomTutorDelete}
        existingTutor={customTutor}
      />
    </div>
  )
}

export default TutorSettingsSheet
