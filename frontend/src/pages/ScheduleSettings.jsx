/**
 * @file pages/ScheduleSettings.jsx
 * @description 일정 설정 페이지 (링글 앱 스타일)
 */

import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, ChevronRight, X } from 'lucide-react'
import { getFromStorage, setToStorage } from '../utils/helpers'
import { notificationService } from '../services/notificationService'
import { scheduleCall, cancelCall, ensurePermissions, isAndroid } from '../utils/callScheduler'

const DAYS = [
  { id: 'sunday', label: '일요일', labelEn: 'Sunday', short: '일' },
  { id: 'monday', label: '월요일', labelEn: 'Monday', short: '월' },
  { id: 'tuesday', label: '화요일', labelEn: 'Tuesday', short: '화' },
  { id: 'wednesday', label: '수요일', labelEn: 'Wednesday', short: '수' },
  { id: 'thursday', label: '목요일', labelEn: 'Thursday', short: '목' },
  { id: 'friday', label: '금요일', labelEn: 'Friday', short: '금' },
  { id: 'saturday', label: '토요일', labelEn: 'Saturday', short: '토' },
]

// 일반 AI 전화만 시간 예약 가능
const CALL_TYPE_INFO = { id: 'normal', label: '일반 AI 전화', color: '#22c55e', bgColor: '#dcfce7' }

const DAY_MAPPING = {
  'sunday': 0,
  'monday': 1,
  'tuesday': 2,
  'wednesday': 3,
  'thursday': 4,
  'friday': 5,
  'saturday': 6
}

// 네이티브 전화 예약 동기화 (컴포넌트 외부 함수)
const syncNativeCallSchedules = async (allSchedules) => {
  if (!isAndroid()) return

  const tutorName = getFromStorage('tutorName', 'AI Tutor')

  // 모든 일정에 대해 다음 발생 시간 계산 및 예약
  let requestCode = 1000 // 예약 ID 시작값

  for (const [dayId, daySchedules] of Object.entries(allSchedules)) {
    const targetDayOfWeek = DAY_MAPPING[dayId]

    for (const schedule of daySchedules) {
      const [hours, minutes] = schedule.time.split(':').map(Number)

      // 다음 발생 시간 계산
      const now = new Date()
      const nextOccurrence = new Date()
      nextOccurrence.setHours(hours, minutes, 0, 0)

      // 오늘의 요일
      const currentDayOfWeek = now.getDay()

      // 다음 해당 요일까지 남은 일수
      let daysUntilTarget = targetDayOfWeek - currentDayOfWeek
      if (daysUntilTarget < 0) {
        daysUntilTarget += 7
      }
      // 오늘이 해당 요일이지만 시간이 지났으면 다음 주
      if (daysUntilTarget === 0 && nextOccurrence <= now) {
        daysUntilTarget = 7
      }

      nextOccurrence.setDate(now.getDate() + daysUntilTarget)

      try {
        await scheduleCall(nextOccurrence, tutorName, requestCode)
        console.log(`[Schedule] Call scheduled for ${dayId} ${schedule.time}, next: ${nextOccurrence}`)
      } catch (error) {
        console.error(`[Schedule] Failed to schedule call:`, error)
      }

      requestCode++
    }
  }

  console.log('[Schedule] All schedules synced')
}

function ScheduleSettings() {
  const navigate = useNavigate()

  const [schedules, setSchedules] = useState({})
  const [showModal, setShowModal] = useState(false)
  const [editingDay, setEditingDay] = useState(null)
  const [editingIndex, setEditingIndex] = useState(null)
  const [selectedHour, setSelectedHour] = useState(7)
  const [selectedMinute, setSelectedMinute] = useState(0)
  const [selectedPeriod, setSelectedPeriod] = useState('오후') // 오전/오후
  const [randomCallEnabled, setRandomCallEnabled] = useState(false) // 랜덤 AI 전화 활성화

  // 휠 피커 refs
  const hourWheelRef = useRef(null)
  const minuteWheelRef = useRef(null)

  useEffect(() => {
    const saved = getFromStorage('callSchedules', {})
    const randomEnabled = getFromStorage('randomCallEnabled', false)
    setRandomCallEnabled(randomEnabled)
    setSchedules(saved)

    // 기존 일정이 있으면 네이티브 예약 동기화
    if (Object.keys(saved).length > 0) {
      syncNativeCallSchedules(saved)
    }
  }, [])

  // 모달이 열릴 때 선택된 값으로 스크롤
  useEffect(() => {
    if (showModal) {
      setTimeout(() => {
        // 시간 휠 스크롤
        if (hourWheelRef.current) {
          const hourIndex = selectedHour - 1
          hourWheelRef.current.scrollTop = hourIndex * 44
        }
        // 분 휠 스크롤
        if (minuteWheelRef.current) {
          minuteWheelRef.current.scrollTop = selectedMinute * 44
        }
      }, 100)
    }
  }, [showModal, selectedHour, selectedMinute])

  // 24시간 → 12시간 변환
  const to12Hour = (hour24) => {
    const period = hour24 >= 12 ? '오후' : '오전'
    const hour12 = hour24 % 12 || 12
    return { period, hour: hour12 }
  }

  // 12시간 → 24시간 변환
  const to24Hour = (period, hour12) => {
    if (period === '오전') {
      return hour12 === 12 ? 0 : hour12
    } else {
      return hour12 === 12 ? 12 : hour12 + 12
    }
  }

  const openAddModal = (dayId) => {
    setEditingDay(dayId)
    setEditingIndex(null)
    setSelectedPeriod('오후')
    setSelectedHour(7)
    setSelectedMinute(0)
    setShowModal(true)
  }

  const openEditModal = (dayId, index) => {
    const schedule = schedules[dayId]?.[index]
    if (schedule) {
      setEditingDay(dayId)
      setEditingIndex(index)
      const [h, m] = schedule.time.split(':').map(Number)
      const { period, hour } = to12Hour(h)
      setSelectedPeriod(period)
      setSelectedHour(hour)
      setSelectedMinute(m)
      setShowModal(true)
    }
  }

  // 랜덤 AI 전화 토글
  const handleRandomCallToggle = () => {
    const newValue = !randomCallEnabled
    setRandomCallEnabled(newValue)
    setToStorage('randomCallEnabled', newValue)
  }

  const handleSave = async () => {
    // Android에서 권한 확인
    if (isAndroid()) {
      const hasPermissions = await ensurePermissions()
      if (!hasPermissions) {
        alert('전화 예약을 위해 필요한 권한을 허용해주세요.')
        return
      }
    }

    // 24시간 형식으로 변환
    const hour24 = to24Hour(selectedPeriod, selectedHour)
    const timeString = `${String(hour24).padStart(2, '0')}:${String(selectedMinute).padStart(2, '0')}`

    const newSchedules = { ...schedules }
    if (!newSchedules[editingDay]) {
      newSchedules[editingDay] = []
    }
    const scheduleItem = { type: 'normal', time: timeString }
    if (editingIndex !== null) {
      newSchedules[editingDay][editingIndex] = scheduleItem
    } else {
      newSchedules[editingDay].push(scheduleItem)
    }
    newSchedules[editingDay].sort((a, b) => a.time.localeCompare(b.time))
    setSchedules(newSchedules)
    setToStorage('callSchedules', newSchedules)
    setShowModal(false)

    // 네이티브 전화 예약 동기화
    await syncNativeCallSchedules(newSchedules)

    // 알림 리마인더 동기화
    await notificationService.syncReminders()
  }

  const handleDelete = async () => {
    if (editingIndex === null) return
    const newSchedules = { ...schedules }
    newSchedules[editingDay].splice(editingIndex, 1)
    if (newSchedules[editingDay].length === 0) {
      delete newSchedules[editingDay]
    }
    setSchedules(newSchedules)
    setToStorage('callSchedules', newSchedules)
    setShowModal(false)

    // 네이티브 전화 예약 동기화
    await syncNativeCallSchedules(newSchedules)

    // 알림 리마인더 동기화
    await notificationService.syncReminders()
  }

  return (
    <div className="schedule-settings-page">
      {/* 헤더 */}
      <header className="page-header">
        <h1>일정 설정</h1>
        <button className="close-btn" onClick={() => navigate(-1)}>
          <X size={24} color="#6b7280" />
        </button>
      </header>

      {/* 랜덤 AI 전화 섹션 */}
      <div className="random-call-section">
        <div className="random-call-header">
          <div className="random-call-info">
            <h3>랜덤 AI 전화</h3>
            <p>AI가 당신의 일정을 분석해서 방해되지 않는 시간에 자동으로 전화해요. 예상치 못한 순간 영어 실력을 테스트받아 보세요!</p>
          </div>
          <div className="toggle-switch" onClick={handleRandomCallToggle}>
            <div className={`toggle-track ${randomCallEnabled ? 'active' : ''}`}>
              <div className="toggle-thumb" />
            </div>
          </div>
        </div>
      </div>

      {/* 일반 AI 전화 섹션 */}
      <div className="normal-call-section">
        <h2 className="section-title">일반 AI 전화</h2>
        <p className="section-desc">원하는 시간에 전화가 걸려와요</p>

        {/* 요일별 리스트 */}
        <div className="schedule-list">
          {DAYS.map((day) => (
            <div key={day.id} className="day-section">
              <div className="day-row">
                <span className="day-name">{day.label}</span>
                <button className="add-btn" onClick={() => openAddModal(day.id)}>
                  <Plus size={22} color="#9ca3af" />
                </button>
              </div>

              {schedules[day.id]?.map((schedule, index) => (
                <div
                  key={index}
                  className="schedule-item"
                  onClick={() => openEditModal(day.id, index)}
                >
                  <div className="schedule-info">
                    <span className="schedule-time">{schedule.time}</span>
                  </div>
                  <ChevronRight size={20} color="#c0c0c0" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>


      {/* 일정 추가/수정 모달 */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-sheet" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{DAYS.find(d => d.id === editingDay)?.label} 일정</h3>
              <button className="close-btn" onClick={() => setShowModal(false)}>
                <X size={24} color="#888" />
              </button>
            </div>

            {/* 시간 선택 - 스크롤 휠 피커 */}
            <div className="time-picker-custom">
              {/* 오전/오후 */}
              <div className="picker-wheel-column">
                <div className="picker-wheel period-wheel">
                  {['오전', '오후'].map((p) => (
                    <div
                      key={p}
                      className={`wheel-item ${selectedPeriod === p ? 'selected' : ''}`}
                      onClick={() => setSelectedPeriod(p)}
                    >
                      {p}
                    </div>
                  ))}
                </div>
              </div>

              {/* 시 */}
              <div className="picker-wheel-column">
                <div className="picker-wheel hour-wheel" ref={hourWheelRef}>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                    <div
                      key={h}
                      className={`wheel-item ${selectedHour === h ? 'selected' : ''}`}
                      onClick={() => setSelectedHour(h)}
                    >
                      {String(h).padStart(2, '0')}
                    </div>
                  ))}
                </div>
              </div>

              <span className="picker-colon">:</span>

              {/* 분 */}
              <div className="picker-wheel-column">
                <div className="picker-wheel minute-wheel" ref={minuteWheelRef}>
                  {Array.from({ length: 60 }, (_, i) => i).map((m) => (
                    <div
                      key={m}
                      className={`wheel-item ${selectedMinute === m ? 'selected' : ''}`}
                      onClick={() => setSelectedMinute(m)}
                    >
                      {String(m).padStart(2, '0')}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 저장 버튼 */}
            <button className="primary-btn" onClick={handleSave}>
              저장
            </button>

            {/* 삭제 버튼 */}
            {editingIndex !== null && (
              <button className="delete-btn" onClick={handleDelete}>
                일정 삭제하기
              </button>
            )}
          </div>
        </div>
      )}

      <style>{`
        .schedule-settings-page {
          min-height: 100vh;
          background: #fafafa;
          display: flex;
          flex-direction: column;
        }

        .page-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 20px;
          background: #fafafa;
        }

        .page-header h1 {
          font-size: 18px;
          font-weight: 700;
          color: #111;
        }

        .close-btn {
          background: none;
          padding: 4px;
          display: flex;
          align-items: center;
        }

        /* 랜덤 AI 전화 섹션 */
        .random-call-section {
          margin: 0 20px 24px;
          background: linear-gradient(135deg, #f3e8ff 0%, #ede9fe 100%);
          border-radius: 16px;
          padding: 20px;
        }

        .random-call-header {
          display: flex;
          align-items: flex-start;
          gap: 16px;
        }

        .random-call-info {
          flex: 1;
        }

        .random-call-info h3 {
          font-size: 16px;
          font-weight: 700;
          color: #111;
          margin-bottom: 8px;
        }

        .random-call-info p {
          font-size: 13px;
          color: #666;
          line-height: 1.5;
        }

        .toggle-switch {
          cursor: pointer;
          flex-shrink: 0;
        }

        .toggle-track {
          width: 48px;
          height: 28px;
          background: #ccc;
          border-radius: 14px;
          position: relative;
          transition: background 0.2s ease;
        }

        .toggle-track.active {
          background: #8b5cf6;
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

        /* 일반 AI 전화 섹션 */
        .normal-call-section {
          padding: 0 20px;
        }

        .section-title {
          font-size: 16px;
          font-weight: 700;
          color: #111;
          margin-bottom: 4px;
        }

        .section-desc {
          font-size: 13px;
          color: #888;
          margin-bottom: 16px;
        }

        .schedule-list {
          flex: 1;
        }

        .day-section {
          margin-bottom: 4px;
        }

        .day-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 0;
          border-bottom: 1px solid #eee;
        }

        .day-name {
          font-size: 15px;
          font-weight: 500;
          color: #111;
        }

        .add-btn {
          background: none;
          padding: 4px;
          display: flex;
          align-items: center;
        }

        .schedule-item {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          padding: 12px 0;
          cursor: pointer;
          gap: 8px;
        }

        .schedule-info {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .schedule-time {
          font-size: 15px;
          color: #111;
          font-weight: 600;
          letter-spacing: 0.5px;
        }

        /* 모달 */
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.4);
          display: flex;
          align-items: flex-end;
          justify-content: center;
          z-index: 1000;
        }

        .modal-sheet {
          background: #fff;
          border-radius: 20px 20px 0 0;
          width: 100%;
          max-width: 480px;
          padding: 24px 20px 32px;
          animation: slideUp 0.2s ease;
        }

        @keyframes slideUp {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }

        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 24px;
        }

        .modal-header h3 {
          font-size: 17px;
          font-weight: 700;
          color: #111;
        }

        .close-btn {
          background: none;
          padding: 4px;
        }

        /* 스크롤 휠 피커 */
        .time-picker-custom {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          padding: 12px;
          background: #f5f5f5;
          border-radius: 16px;
          margin-bottom: 24px;
        }

        .picker-wheel-column {
          position: relative;
        }

        .picker-wheel {
          height: 150px;
          overflow-y: auto;
          scroll-snap-type: y mandatory;
          -webkit-overflow-scrolling: touch;
          scrollbar-width: none;
          -ms-overflow-style: none;
          background: #fff;
          border-radius: 12px;
        }

        .picker-wheel::-webkit-scrollbar {
          display: none;
        }

        .period-wheel {
          width: 60px;
        }

        .hour-wheel {
          width: 56px;
        }

        .minute-wheel {
          width: 56px;
        }

        .wheel-item {
          height: 44px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 18px;
          font-weight: 500;
          color: #bbb;
          cursor: pointer;
          scroll-snap-align: center;
          transition: all 0.15s ease;
        }

        .wheel-item.selected {
          font-size: 22px;
          font-weight: 700;
          color: #111;
          background: #f0f0f0;
        }

        .wheel-item:active {
          background: #eee;
        }

        .picker-colon {
          font-size: 24px;
          font-weight: 700;
          color: #111;
          padding: 0 2px;
          align-self: center;
        }

        .primary-btn {
          width: 100%;
          padding: 16px;
          background: #111;
          color: white;
          border-radius: 14px;
          font-size: 15px;
          font-weight: 600;
          margin-bottom: 12px;
          transition: all 0.15s ease;
        }

        .primary-btn:active {
          background: #333;
        }

        .delete-btn {
          width: 100%;
          padding: 14px;
          background: none;
          color: #999;
          font-size: 14px;
          font-weight: 500;
        }
      `}</style>
    </div>
  )
}

export default ScheduleSettings
