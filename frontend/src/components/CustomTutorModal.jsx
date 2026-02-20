/**
 * @file components/CustomTutorModal.jsx
 * @description 나만의 AI 튜터 생성 모달
 */

import { useState, useRef, useEffect, useCallback } from 'react'
import { X, Camera, Check, Loader2, Trash2, Mic, Square, Play, Pause, RotateCcw, Sparkles } from 'lucide-react'
import { getFromStorage, setToStorage } from '../utils/helpers'
import { STORAGE_KEYS, ACCENTS, GENDERS, CONVERSATION_STYLES } from '../constants'
import { haptic } from '../utils/capacitor'
import { uploadPetImage, saveCustomTutor, getCustomTutor, deleteCustomTutor, cloneVoice } from '../utils/api'
import './CustomTutorModal.css'

// 성격 태그 옵션
const PERSONALITY_TAGS = [
  '밝은', '차분한', '친절한', '유쾌한', '따뜻한',
  '활발한', '전문적', '편안한', '다정한', '논리적'
]

// 음성 녹음용 샘플 문장
const VOICE_SAMPLE_SENTENCE = "Hello, my name is your personal tutor. I'm excited to help you learn English today!"

function CustomTutorModal({ isOpen, onClose, onSave, onDelete, existingTutor = null }) {
  const [tutorImage, setTutorImage] = useState(null)
  const [tutorImageUrl, setTutorImageUrl] = useState(null)
  const [tutorName, setTutorName] = useState('')
  const [selectedStyle, setSelectedStyle] = useState('teacher')
  const [selectedAccent, setSelectedAccent] = useState('us')
  const [selectedGender, setSelectedGender] = useState('female')
  const [selectedTags, setSelectedTags] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [isInitializing, setIsInitializing] = useState(false)
  const [error, setError] = useState(null)
  const fileInputRef = useRef(null)

  // 음성 녹음 관련 상태
  const [isRecording, setIsRecording] = useState(false)
  const [recordedAudio, setRecordedAudio] = useState(null)
  const [recordingTime, setRecordingTime] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [voiceId, setVoiceId] = useState(null)
  const [isCloning, setIsCloning] = useState(false)
  const mediaRecorderRef = useRef(null)
  const audioChunksRef = useRef([])
  const timerRef = useRef(null)
  const audioRef = useRef(null)

  // 기존 튜터 데이터 로드
  useEffect(() => {
    if (isOpen) {
      setError(null)
      if (existingTutor) {
        setTutorImage(existingTutor.image || null)
        setTutorImageUrl(existingTutor.image || null)
        setTutorName(existingTutor.name || '')
        setSelectedStyle(existingTutor.conversationStyle || 'teacher')
        setSelectedAccent(existingTutor.accent || 'us')
        setSelectedGender(existingTutor.gender || 'female')
        setSelectedTags(existingTutor.tags || [])
        setVoiceId(existingTutor.voiceId || null)
        setIsInitializing(false)
      } else {
        // 새 튜터 생성 시 초기화
        setIsInitializing(true)
        loadCustomTutorFromStorage()
          .catch(err => {
            console.error('[CustomTutor] Load error:', err)
          })
          .finally(() => {
            setIsInitializing(false)
          })
      }
    }
  }, [isOpen, existingTutor])

  // 컴포넌트 언마운트 시 정리
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      if (audioRef.current) audioRef.current.pause()
    }
  }, [])

  const loadCustomTutorFromStorage = async () => {
    try {
      // 서버에서 먼저 로드 (presigned URL 포함)
      const response = await getCustomTutor()
      if (response && response.success && response.tutor) {
        setTutorImage(response.tutor.image || null)
        setTutorImageUrl(response.tutor.image || null)
        setTutorName(response.tutor.name || '')
        setSelectedStyle(response.tutor.conversationStyle || 'teacher')
        setSelectedAccent(response.tutor.accent || 'us')
        setSelectedGender(response.tutor.gender || 'female')
        setSelectedTags(response.tutor.tags || [])
        setVoiceId(response.tutor.voiceId || null)
        return
      }
    } catch (err) {
      console.warn('[CustomTutor] Server load failed, falling back to localStorage:', err)
    }

    // 로컬스토리지 폴백
    try {
      const saved = getFromStorage(STORAGE_KEYS.CUSTOM_TUTOR, null)
      if (saved) {
        setTutorImage(saved.image || null)
        setTutorImageUrl(saved.image || null)
        setTutorName(saved.name || '')
        setSelectedStyle(saved.conversationStyle || 'teacher')
        setSelectedAccent(saved.accent || 'us')
        setSelectedGender(saved.gender || 'female')
        setSelectedTags(saved.tags || [])
        setVoiceId(saved.voiceId || null)
      }
    } catch (localErr) {
      console.warn('[CustomTutor] localStorage load failed:', localErr)
    }
  }

  // 음성 녹음 중지 (useCallback은 early return 전에 있어야 함)
  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
      clearInterval(timerRef.current)
      haptic.medium()
    }
  }, [isRecording])

  if (!isOpen) return null

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        const maxSize = 300
        let width = img.width
        let height = img.height

        if (width > height) {
          if (width > maxSize) {
            height *= maxSize / width
            width = maxSize
          }
        } else {
          if (height > maxSize) {
            width *= maxSize / height
            height = maxSize
          }
        }

        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)

        const resizedImage = canvas.toDataURL('image/jpeg', 0.8)
        setTutorImage(resizedImage)
        setTutorImageUrl(null)
      }
      img.src = event.target.result
    }
    reader.readAsDataURL(file)
  }

  const handleTagToggle = (tag) => {
    haptic.selection()
    setSelectedTags(prev => {
      if (prev.includes(tag)) {
        return prev.filter(t => t !== tag)
      } else if (prev.length < 2) {
        return [...prev, tag]
      }
      return prev
    })
  }

  // 음성 녹음 시작
  const startRecording = async () => {
    try {
      setError(null)
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' })
      mediaRecorderRef.current = mediaRecorder
      audioChunksRef.current = []

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data)
        }
      }

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' })
        const audioUrl = URL.createObjectURL(audioBlob)
        setRecordedAudio({ blob: audioBlob, url: audioUrl })
        stream.getTracks().forEach(track => track.stop())
      }

      mediaRecorder.start()
      setIsRecording(true)
      setRecordingTime(0)
      haptic.medium()

      timerRef.current = setInterval(() => {
        setRecordingTime(prev => {
          if (prev >= 60) {
            stopRecording()
            return 60
          }
          return prev + 1
        })
      }, 1000)
    } catch (err) {
      console.error('[Voice] Recording error:', err)
      setError('마이크 접근 권한이 필요합니다')
    }
  }

  // 녹음 재생/일시정지
  const togglePlayback = () => {
    if (!audioRef.current) {
      audioRef.current = new Audio(recordedAudio.url)
      audioRef.current.onended = () => setIsPlaying(false)
    }

    if (isPlaying) {
      audioRef.current.pause()
      setIsPlaying(false)
    } else {
      audioRef.current.play()
      setIsPlaying(true)
    }
    haptic.light()
  }

  // 재녹음
  const resetRecording = () => {
    setRecordedAudio(null)
    setRecordingTime(0)
    setVoiceId(null)
    haptic.light()
  }

  // 음성 클로닝
  const handleVoiceClone = async () => {
    if (!recordedAudio) return

    setIsCloning(true)
    setError(null)
    haptic.medium()

    try {
      const reader = new FileReader()
      const base64Audio = await new Promise((resolve, reject) => {
        reader.onloadend = () => resolve(reader.result)
        reader.onerror = reject
        reader.readAsDataURL(recordedAudio.blob)
      })

      const voiceName = tutorName || '나만의 튜터'
      const response = await cloneVoice(base64Audio, voiceName)

      if (response?.success && response.voiceId) {
        setVoiceId(response.voiceId)
        haptic.success()
      } else {
        throw new Error(response?.error || '음성 클로닝 실패')
      }
    } catch (err) {
      console.error('[Voice] Clone error:', err)
      setError(`음성 학습 실패: ${err.message || '알 수 없는 오류'}`)
      haptic.error()
    } finally {
      setIsCloning(false)
    }
  }

  // 녹음 시간 포맷
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const handleSave = async () => {
    if (!tutorName.trim()) {
      setError('튜터 이름을 입력해주세요')
      return
    }

    haptic.medium()
    setIsLoading(true)
    setError(null)

    try {
      let finalImageUrl = tutorImageUrl

      // 새 이미지가 base64인 경우 S3에 업로드
      if (tutorImage && tutorImage.startsWith('data:')) {
        const uploadResponse = await uploadPetImage(tutorImage)
        if (uploadResponse.success) {
          finalImageUrl = uploadResponse.imageUrl
        }
      }

      // 모달 내에서 클로닝한 voiceId 우선, 아니면 기존 voiceId 유지
      const existingData = getFromStorage(STORAGE_KEYS.CUSTOM_TUTOR, null)
      const finalVoiceId = voiceId || existingData?.voiceId || null

      const tutorData = {
        id: 'custom-tutor',
        name: tutorName.trim(),
        image: finalImageUrl || tutorImage,
        conversationStyle: selectedStyle,
        accent: selectedAccent,
        gender: selectedGender,
        genderLabel: selectedGender === 'female' ? '여성' : '남성',
        nationality: ACCENTS.find(a => a.id === selectedAccent)?.label || '미국',
        tags: selectedTags.length > 0 ? selectedTags : ['나만의', '튜터'],
        isCustom: true,
        voiceId: finalVoiceId,
        hasCustomVoice: !!finalVoiceId,
        updatedAt: new Date().toISOString()
      }

      // 서버에 저장
      try {
        await saveCustomTutor(tutorData)

        // 저장 후 presigned URL을 포함한 데이터 다시 조회
        const response = await getCustomTutor()
        if (response.success && response.tutor) {
          const tutorWithPresignedUrl = {
            ...tutorData,
            image: response.tutor.image // presigned URL
          }
          setToStorage(STORAGE_KEYS.CUSTOM_TUTOR, tutorWithPresignedUrl)
          onSave?.(tutorWithPresignedUrl)
        } else {
          setToStorage(STORAGE_KEYS.CUSTOM_TUTOR, tutorData)
          onSave?.(tutorData)
        }
      } catch (serverErr) {
        console.warn('[CustomTutor] Server save failed:', serverErr)
        setToStorage(STORAGE_KEYS.CUSTOM_TUTOR, tutorData)
        onSave?.(tutorData)
      }

      onClose()
    } catch (err) {
      console.error('[CustomTutor] Save error:', err)
      setError('저장 중 오류가 발생했습니다')
    } finally {
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    haptic.light()
    onClose()
  }

  const handleDelete = async () => {
    if (!tutorImage && !tutorName) {
      return
    }

    haptic.medium()
    setIsLoading(true)
    setError(null)

    try {
      // 서버에서 삭제
      await deleteCustomTutor()

      // 로컬 스토리지 삭제
      setToStorage(STORAGE_KEYS.CUSTOM_TUTOR, null)

      // 상태 초기화
      setTutorImage(null)
      setTutorImageUrl(null)
      setTutorName('')
      setSelectedStyle('teacher')
      setSelectedAccent('us')
      setSelectedGender('female')
      setSelectedTags([])

      onDelete?.()
      onClose()
    } catch (err) {
      console.error('[CustomTutor] Delete error:', err)
      setError('삭제 중 오류가 발생했습니다')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="custom-tutor-overlay">
      <div className="custom-tutor-backdrop" onClick={handleClose} />

      <div className="custom-tutor-modal">
        {/* 헤더 */}
        <div className="custom-tutor-header">
          <h2>나만의 AI 튜터</h2>
          <button className="custom-tutor-close" onClick={handleClose}>
            <X size={20} />
          </button>
        </div>

        {/* 컨텐츠 */}
        <div className="custom-tutor-content">
          {isInitializing ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 20px', gap: '12px' }}>
              <Loader2 size={32} className="spin" style={{ color: '#666' }} />
              <p style={{ color: '#888', fontSize: '14px' }}>튜터 정보 불러오는 중...</p>
            </div>
          ) : (
            <>
          {/* 이미지 업로드 */}
          <div
            className={`tutor-upload-area ${tutorImage ? 'has-image' : ''}`}
            onClick={() => fileInputRef.current?.click()}
          >
            {tutorImage ? (
              <img src={tutorImage} alt="튜터" className="tutor-preview" />
            ) : (
              <>
                <Camera size={32} color="#888" />
                <p>사진 선택</p>
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              hidden
            />
          </div>

          {/* 이름 입력 */}
          <div className="form-group">
            <label className="form-label">튜터 이름</label>
            <input
              type="text"
              className="form-input"
              placeholder="예: Sarah, Mike..."
              value={tutorName}
              onChange={(e) => setTutorName(e.target.value)}
              maxLength={20}
            />
          </div>

          {/* 대화 스타일 */}
          <div className="form-group">
            <label className="form-label">대화 스타일</label>
            <div className="style-options">
              {(CONVERSATION_STYLES || []).map((style) => (
                <button
                  key={style.id}
                  className={`style-option ${selectedStyle === style.id ? 'selected' : ''}`}
                  onClick={() => {
                    haptic.selection()
                    setSelectedStyle(style.id)
                  }}
                >
                  <span className="style-label">{style.label}</span>
                  <span className="style-desc">{style.description}</span>
                  {selectedStyle === style.id && (
                    <span className="style-check"><Check size={14} /></span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* 악센트 & 성별 */}
          <div className="form-row">
            <div className="form-group half">
              <label className="form-label">악센트</label>
              <div className="chip-options">
                {(ACCENTS || []).map((accent) => (
                  <button
                    key={accent.id}
                    className={`chip-option ${selectedAccent === accent.id ? 'selected' : ''}`}
                    onClick={() => {
                      haptic.selection()
                      setSelectedAccent(accent.id)
                    }}
                  >
                    {accent.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group half">
              <label className="form-label">성별</label>
              <div className="chip-options">
                {(GENDERS || []).map((gender) => (
                  <button
                    key={gender.id}
                    className={`chip-option ${selectedGender === gender.id ? 'selected' : ''}`}
                    onClick={() => {
                      haptic.selection()
                      setSelectedGender(gender.id)
                    }}
                  >
                    {gender.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 성격 태그 */}
          <div className="form-group">
            <label className="form-label">성격 태그 (최대 2개)</label>
            <div className="tag-options">
              {(PERSONALITY_TAGS || []).map((tag) => (
                <button
                  key={tag}
                  className={`tag-option ${selectedTags.includes(tag) ? 'selected' : ''}`}
                  onClick={() => handleTagToggle(tag)}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* 나만의 음성 섹션 */}
          <div className="form-group voice-section">
            <label className="form-label">
              <Mic size={14} style={{ marginRight: 4, verticalAlign: 'middle' }} />
              나만의 음성 (선택)
              {voiceId && <span className="voice-badge">학습됨</span>}
            </label>
            <p className="voice-desc">AI 튜터가 나의 목소리로 말해요</p>

            {!voiceId && (
              <div className="voice-sample">
                <span className="sample-label">아래 문장을 읽어주세요:</span>
                <p className="sample-text">"{VOICE_SAMPLE_SENTENCE}"</p>
              </div>
            )}

            <div className="voice-controls">
              {!recordedAudio ? (
                <button
                  className={`voice-record-btn ${isRecording ? 'recording' : ''}`}
                  onClick={isRecording ? stopRecording : startRecording}
                  disabled={voiceId}
                >
                  {isRecording ? (
                    <>
                      <Square size={18} />
                      <span>{formatTime(recordingTime)}</span>
                    </>
                  ) : voiceId ? (
                    <>
                      <Check size={18} />
                      <span>음성 학습 완료</span>
                    </>
                  ) : (
                    <>
                      <Mic size={18} />
                      <span>녹음 시작</span>
                    </>
                  )}
                </button>
              ) : (
                <div className="voice-recorded">
                  <button className="voice-play-btn" onClick={togglePlayback}>
                    {isPlaying ? <Pause size={16} /> : <Play size={16} />}
                  </button>
                  <span className="voice-time">{formatTime(recordingTime)}</span>
                  <button className="voice-reset-btn" onClick={resetRecording}>
                    <RotateCcw size={14} />
                  </button>
                </div>
              )}
            </div>

            {recordedAudio && !voiceId && (
              <button
                className="voice-clone-btn"
                onClick={handleVoiceClone}
                disabled={isCloning}
              >
                {isCloning ? (
                  <>
                    <Loader2 size={14} className="spin" />
                    <span>학습 중...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={14} />
                    <span>이 음성으로 학습</span>
                  </>
                )}
              </button>
            )}

            {voiceId && (
              <button className="voice-reset-link" onClick={resetRecording}>
                다시 녹음하기
              </button>
            )}
          </div>

          {/* 에러 메시지 */}
          {error && <p className="error-message">{error}</p>}
            </>
          )}
        </div>

        {/* 버튼 */}
        <div className="custom-tutor-buttons">
          {(tutorImage || tutorName) && (
            <button
              className="delete-btn"
              onClick={handleDelete}
              disabled={isLoading}
            >
              <Trash2 size={16} />
              <span>삭제</span>
            </button>
          )}
          <button
            className="save-btn"
            onClick={handleSave}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 size={16} className="spin" />
                <span>저장 중...</span>
              </>
            ) : (
              '저장하기'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

export default CustomTutorModal
