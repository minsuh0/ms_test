/**
 * @file pages/Settings.jsx
 * @description 맞춤설정 메인 페이지 (링글 앱 100% 동일 스타일)
 *
 * - 헤더: "AI 전화" + 탭 (전화/맞춤설정/전화내역)
 * - 동적 값 표시 (주 N회, 튜터명, 주제 N개)
 * - 하단 네비게이션 바 (6개 탭)
 */

import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronRight, Check, LogOut, PawPrint, Sliders, ArrowLeft } from 'lucide-react'
import { getFromStorage, setToStorage } from '../utils/helpers'
import { haptic } from '../utils/capacitor'
import { STORAGE_KEYS } from '../constants'
import { useAuth } from '../auth'
import { PetUploadModal } from '../components'
import { getPet } from '../utils/api'

function Settings() {
  const navigate = useNavigate()
  const { user, signOut } = useAuth()

  // 설정 상태
  const [showToast, setShowToast] = useState(false)
  const [toastMessage, setToastMessage] = useState('')

  // 동적 값 상태
  const [scheduleCount, setScheduleCount] = useState(0)

  // 반려동물 상태
  const [petData, setPetData] = useState(null)
  const [showPetModal, setShowPetModal] = useState(false)
  const [usePetAsProfile, setUsePetAsProfile] = useState(() => getFromStorage('usePetAsProfile', false))

  // 토스트 표시 함수
  const displayToast = (message) => {
    setToastMessage(message)
    setShowToast(true)
    setTimeout(() => setShowToast(false), 2000)
  }

  // 초기 로드
  useEffect(() => {
    // 일정 카운트 (요일별 일정 합계)
    const schedules = getFromStorage('callSchedules', {})
    let totalSchedules = 0
    Object.values(schedules).forEach(daySchedules => {
      totalSchedules += daySchedules.length
    })
    setScheduleCount(totalSchedules)

    // 반려동물 정보 로드
    loadPetData()
  }, [])

  // 반려동물 정보 로드
  const loadPetData = async () => {
    try {
      const response = await getPet()
      console.log('[Settings] getPet response:', response)
      if (response.success && response.pet) {
        setPetData({
          image: response.pet.imageUrl,
          name: response.pet.name
        })
        console.log('[Settings] Pet loaded from server:', response.pet.imageUrl)
      } else {
        // 로컬 스토리지 폴백
        const localPet = getFromStorage(STORAGE_KEYS.PET_CHARACTER, null)
        console.log('[Settings] Using local pet:', localPet)
        if (localPet) {
          setPetData(localPet)
        }
      }
    } catch (err) {
      console.error('[Settings] getPet error:', err)
      // 로컬 스토리지 폴백
      const localPet = getFromStorage(STORAGE_KEYS.PET_CHARACTER, null)
      if (localPet) {
        setPetData(localPet)
      }
    }
  }

  // 캐릭터 저장 완료 핸들러
  const handlePetSave = (pet) => {
    setPetData(pet)
    displayToast('캐릭터가 등록되었습니다')
  }

  // 캐릭터를 프로필로 사용 토글
  const handlePetProfileToggle = () => {
    if (!petData?.image) {
      displayToast('먼저 캐릭터를 등록해주세요')
      return
    }
    haptic.selection()
    const newValue = !usePetAsProfile
    setUsePetAsProfile(newValue)
    setToStorage('usePetAsProfile', newValue)
    displayToast(newValue ? '프로필이 변경되었습니다 🐾' : '기본 프로필로 변경되었습니다')
  }

  // 네비게이션 핸들러
  const handleNav = (action) => {
    haptic.light()
    action()
  }

  // 로그아웃 핸들러
  const handleLogout = async () => {
    haptic.medium()
    try {
      await signOut()
    } catch (err) {
      console.error('Logout error:', err)
    } finally {
      // Always navigate to login, even if signOut fails
      navigate('/auth/login', { replace: true })
    }
  }

  return (
    <div className="settings-page">
      {/* 상단 헤더 - 심플 버전 */}
      <header className="settings-header">
        <button className="back-btn" onClick={() => { haptic.light(); navigate(-1) }}>
          <ArrowLeft size={24} />
        </button>
        <h1>맞춤설정</h1>
        <div className="header-spacer" />
      </header>

      {/* 메인 콘텐츠 */}
      <div className="page-content">
        {/* 공통 설정 섹션 */}
        <section className="settings-section">
          <h2 className="section-label">공통 설정</h2>
          <div className="settings-list">
            <div className="settings-item" onClick={() => handleNav(() => navigate('/settings/schedule'))}>
              <span className="item-label">일정</span>
              <div className="item-right">
                <span className="item-value">주 {scheduleCount}회</span>
                <ChevronRight size={20} color="#c0c0c0" />
              </div>
            </div>
            <div
              className="settings-item"
              onClick={() => handleNav(() => navigate('/settings/conversation-profile'))}
            >
              <span className="item-label">맞춤형 대화 설정</span>
              <div className="item-right">
                <span className="item-value item-value-icon" style={{ color: '#8b5cf6' }}><Sliders size={14} />관심사</span>
                <ChevronRight size={20} color="#c0c0c0" />
              </div>
            </div>
          </div>
        </section>

        {/* 알림 캐릭터 섹션 */}
        <section className="settings-section">
          <h2 className="section-label">알림 캐릭터</h2>
          <div className="settings-list">
            <div
              className="pet-character-card"
              onClick={() => {
                haptic.light()
                setShowPetModal(true)
              }}
            >
              {petData?.image ? (
                <>
                  <div className="pet-preview-circle">
                    <img src={petData.image} alt={petData.name || '반려동물'} />
                  </div>
                  <div className="pet-info">
                    <span className="pet-name">{petData.name || '나의 반려동물'}</span>
                    <span className="pet-hint">학습 알림에 함께 등장해요</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="pet-placeholder-circle">
                    <PawPrint size={28} color="#999" />
                  </div>
                  <div className="pet-info">
                    <span className="pet-name">알림받고 싶은 캐릭터</span>
                    <span className="pet-hint">학습 알림이 더 즐거워져요</span>
                  </div>
                </>
              )}
              <ChevronRight size={20} color="#c0c0c0" />
            </div>

            {/* 프로필 사진으로 사용 토글 */}
            <div className="settings-item">
              <span className="item-label">프로필 사진으로 사용</span>
              <div className="toggle-switch" onClick={handlePetProfileToggle}>
                <div className={`toggle-track ${usePetAsProfile && petData?.image ? 'active' : ''}`}>
                  <div className="toggle-thumb" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 로그아웃 버튼 */}
        <div className="logout-section">
          <button className="logout-btn" onClick={handleLogout}>
            <LogOut size={18} />
            <span>로그아웃</span>
          </button>
          <p className="logout-email">{user?.email || ''}</p>
        </div>

      </div>

      {/* 토스트 메시지 */}
      {showToast && (
        <div className="toast">
          <Check size={18} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 반려동물 등록 모달 */}
      <PetUploadModal
        isOpen={showPetModal}
        onClose={() => setShowPetModal(false)}
        onSave={handlePetSave}
      />

      <style>{`
        .settings-page {
          min-height: 100vh;
          background: #fafafa;
          display: flex;
          flex-direction: column;
          padding-bottom: 24px;
        }

        /* 심플 헤더 */
        .settings-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 20px;
          padding-top: calc(16px + env(safe-area-inset-top));
          background: #fafafa;
        }

        .settings-header .back-btn {
          background: none;
          border: none;
          color: #666;
          padding: 8px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 8px;
          transition: background 0.2s;
        }

        .settings-header .back-btn:active {
          background: rgba(0, 0, 0, 0.05);
        }

        .settings-header h1 {
          font-size: 18px;
          font-weight: 700;
          color: #111;
          margin: 0;
        }

        .settings-header .header-spacer {
          width: 40px;
        }

        /* 이전 스타일 (호환성) */
        .streak-badge {
          display: none;
          border-radius: 20px;
          border: none;
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
        }

        .streak-badge:active {
          opacity: 0.7;
        }

        .streak-count {
          font-size: 13px;
          font-weight: 600;
          color: white;
        }

        /* Profile Dropdown */
        .profile-wrapper {
          position: relative;
        }

        .profile-btn {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: #f0f0f0;
          border: none;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          overflow: hidden;
        }

        .profile-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .profile-backdrop {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 99;
        }

        .profile-menu {
          position: absolute;
          top: calc(100% + 8px);
          right: 0;
          background: #fff;
          border-radius: 14px;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.12);
          min-width: 200px;
          z-index: 100;
          overflow: hidden;
          animation: profileFadeIn 0.15s ease;
        }

        @keyframes profileFadeIn {
          from {
            opacity: 0;
            transform: translateY(-8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .profile-info {
          padding: 14px 16px;
          border-bottom: 1px solid #f0f0f0;
        }

        .profile-email {
          font-size: 13px;
          color: #666;
          display: block;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .logout-menu-btn {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 14px 16px;
          background: none;
          border: none;
          font-size: 14px;
          color: #666;
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .logout-menu-btn:active {
          background: #f5f5f5;
        }

        /* 탭 네비게이션 */
        .tab-nav {
          display: flex;
          background: #fff;
          margin: 0 16px;
          padding: 4px;
          border-radius: 12px;
          gap: 4px;
        }

        .tab-item {
          flex: 1;
          padding: 10px 0;
          font-size: 14px;
          font-weight: 500;
          color: #888;
          background: none;
          border-radius: 10px;
          transition: all 0.2s ease;
        }

        .tab-item.active {
          color: #111;
          background: #f0f0f0;
          font-weight: 600;
        }

        /* 페이지 콘텐츠 */
        .page-content {
          flex: 1;
          padding: 24px 20px;
          overflow-y: auto;
        }

        /* 설정 섹션 */
        .settings-section {
          margin-bottom: 32px;
        }

        .section-label {
          font-size: 12px;
          font-weight: 600;
          color: #999;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 12px;
          padding-left: 4px;
        }

        .settings-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .settings-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 18px;
          background: #fff;
          border-radius: 14px;
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .settings-item:active {
          background: #f5f5f5;
          transform: scale(0.99);
        }

        .item-label {
          font-size: 15px;
          font-weight: 500;
          color: #222;
        }

        .item-right {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .item-value {
          font-size: 14px;
          color: #888;
        }

        .item-value-icon {
          display: flex;
          align-items: center;
          gap: 4px;
        }

        /* 토글 스위치 */
        .toggle-switch {
          cursor: pointer;
        }

        .toggle-track {
          width: 48px;
          height: 28px;
          background: #ddd;
          border-radius: 14px;
          position: relative;
          transition: background 0.2s ease;
        }

        .toggle-track.active {
          background: #111;
        }

        .toggle-thumb {
          width: 24px;
          height: 24px;
          background: white;
          border-radius: 50%;
          position: absolute;
          top: 2px;
          left: 2px;
          transition: transform 0.2s ease;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
        }

        .toggle-track.active .toggle-thumb {
          transform: translateX(20px);
        }

        /* 토스트 메시지 */
        .toast {
          position: fixed;
          bottom: 40px;
          left: 50%;
          transform: translateX(-50%);
          background: #1a1a1a;
          color: white;
          padding: 14px 24px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 15px;
          font-weight: 500;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
          animation: toastFadeIn 0.3s ease;
          z-index: 2000;
        }

        .toast svg {
          color: #22c55e;
        }

        @keyframes toastFadeIn {
          from {
            opacity: 0;
            transform: translateX(-50%) translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
          }
        }

        /* 모달 */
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

        .modal-sheet {
          background: white;
          border-radius: 20px 20px 0 0;
          width: 100%;
          max-width: 480px;
          padding: 24px 20px 32px;
          animation: slideUp 0.3s ease;
        }

        @keyframes slideUp {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }

        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }

        .modal-header h3 {
          font-size: 18px;
          font-weight: 600;
          color: #1a1a1a;
        }

        .modal-close {
          background: none;
          padding: 4px;
        }

        .modal-desc {
          font-size: 14px;
          color: #888;
          margin-bottom: 20px;
        }

        .name-input {
          width: 100%;
          padding: 16px;
          border: 1.5px solid #e0e0e0;
          border-radius: 12px;
          font-size: 16px;
          margin-bottom: 24px;
          box-sizing: border-box;
        }

        .name-input:focus {
          border-color: #111;
          outline: none;
        }

        .primary-btn {
          width: 100%;
          padding: 16px;
          background: #111;
          color: white;
          border-radius: 12px;
          font-size: 16px;
          font-weight: 600;
        }

        .primary-btn:active {
          background: #333;
        }

        /* 대화 스타일 옵션 */
        .style-options {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .style-option {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px;
          background: #fafafa;
          border-radius: 12px;
          border: 1.5px solid transparent;
          cursor: pointer;
          transition: all 0.15s ease;
          text-align: left;
        }

        .style-option:active {
          transform: scale(0.98);
        }

        .style-option.selected {
          background: #fff;
          border-color: #111;
        }

        .style-option-content {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .style-label {
          font-size: 15px;
          font-weight: 600;
          color: #111;
        }

        .style-desc {
          font-size: 13px;
          color: #888;
        }

        /* 반려동물 카드 */
        .pet-character-card {
          display: flex;
          align-items: center;
          padding: 16px 18px;
          background: #fff;
          border-radius: 14px;
          cursor: pointer;
          transition: all 0.15s ease;
          gap: 14px;
        }

        .pet-character-card:active {
          background: #f5f5f5;
          transform: scale(0.99);
        }

        .pet-preview-circle {
          width: 56px;
          height: 56px;
          border-radius: 50%;
          overflow: hidden;
          flex-shrink: 0;
          background: #f5f5f5;
        }

        .pet-preview-circle img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .pet-placeholder-circle {
          width: 56px;
          height: 56px;
          border-radius: 50%;
          background: #f5f5f5;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          border: 2px dashed #ddd;
        }

        .pet-info {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .pet-name {
          font-size: 15px;
          font-weight: 600;
          color: #222;
        }

        .pet-hint {
          font-size: 13px;
          color: #888;
        }

        /* 캘린더 관심사 설정 */
        .item-left-with-icon {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .calendar-hint {
          font-size: 13px;
          color: #888;
          padding: 8px 18px 0;
        }

        .calendar-interest-options {
          display: flex;
          flex-direction: column;
          gap: 10px;
          margin-bottom: 24px;
          max-height: 320px;
          overflow-y: auto;
        }

        .calendar-interest-option {
          display: flex;
          align-items: flex-start;
          gap: 14px;
          padding: 16px;
          background: #fafafa;
          border-radius: 12px;
          border: 1.5px solid transparent;
          cursor: pointer;
          transition: all 0.15s ease;
          text-align: left;
          width: 100%;
        }

        .calendar-interest-option:active {
          transform: scale(0.98);
        }

        .calendar-interest-option.selected {
          background: #f5f0ff;
          border-color: #8b5cf6;
        }

        .interest-checkbox {
          width: 24px;
          height: 24px;
          border-radius: 6px;
          background: #ddd;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: background 0.15s ease;
        }

        .calendar-interest-option.selected .interest-checkbox {
          background: #8b5cf6;
        }

        .interest-content {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .interest-label {
          font-size: 15px;
          font-weight: 600;
          color: #111;
        }

        .interest-desc {
          font-size: 13px;
          color: #888;
          line-height: 1.4;
        }

        /* 로그아웃 섹션 */
        .logout-section {
          padding: 30px 20px 40px;
          text-align: center;
        }

        .logout-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 14px 28px;
          background: #fff;
          border: 1.5px solid #e5e5e5;
          border-radius: 12px;
          font-size: 15px;
          font-weight: 500;
          color: #666;
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .logout-btn:active {
          transform: scale(0.98);
          background: #f5f5f5;
        }

        .logout-email {
          margin-top: 12px;
          font-size: 13px;
          color: #999;
        }

      `}</style>
    </div>
  )
}

export default Settings
