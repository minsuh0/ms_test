/**
 * @file components/BottomNav.jsx
 * @description 하단 네비게이션 바 컴포넌트
 *
 * 4개 탭 하단 네비게이션: 내역, 전화, 맞춤설정, 스케줄
 *
 * @example
 * <BottomNav activeTab="call" onTabChange={handleTabChange} />
 */

import { useNavigate } from 'react-router-dom'
import {
  ClipboardList,
  Phone,
  Settings,
  Calendar,
} from 'lucide-react'

/**
 * 네비게이션 탭 설정
 * @constant {Array<Object>}
 */
const NAV_TABS = [
  { id: 'history', label: '내역', icon: ClipboardList, path: '/history' },
  { id: 'call', label: '전화', icon: Phone, path: '/' },
  { id: 'settings', label: '맞춤설정', icon: Settings, path: '/settings/tutor' },
  { id: 'schedule', label: '스케줄', icon: Calendar, path: '/settings/schedule' },
]

/**
 * 하단 네비게이션 바 컴포넌트
 *
 * @param {Object} props - 컴포넌트 props
 * @param {string} [props.activeTab='call'] - 현재 활성화된 탭 ID
 * @param {Function} [props.onTabChange] - 탭 변경 시 호출될 콜백 함수
 * @returns {JSX.Element} 하단 네비게이션 컴포넌트
 */
function BottomNav({ activeTab = 'call', onTabChange }) {
  const navigate = useNavigate()

  /**
   * 탭 클릭 핸들러
   * @param {Object} tab - 클릭된 탭 정보
   */
  const handleTabClick = (tab) => {
    // 콜백 함수가 있으면 호출
    if (onTabChange) {
      onTabChange(tab.id)
    }

    // 경로가 있으면 네비게이션
    if (tab.path) {
      navigate(tab.path)
    }
  }

  return (
    <nav style={styles.container}>
      {NAV_TABS.map((tab) => {
        const Icon = tab.icon
        const isActive = activeTab === tab.id

        return (
          <button
            key={tab.id}
            style={{
              ...styles.navItem,
              ...(isActive ? styles.navItemActive : {}),
            }}
            onClick={() => handleTabClick(tab)}
          >
            <Icon size={22} style={{ strokeWidth: 1.5 }} />
            <span style={styles.navLabel}>{tab.label}</span>
          </button>
        )
      })}
    </nav>
  )
}

/**
 * 컴포넌트 스타일 정의
 * @constant {Object}
 */
const styles = {
  container: {
    position: 'fixed',
    bottom: 0,
    left: 0,
    right: 0,
    background: 'white',
    borderTop: '1px solid #e5e7eb',
    display: 'flex',
    justifyContent: 'space-around',
    padding: '8px 0 20px',
    maxWidth: 500,
    margin: '0 auto',
  },
  navItem: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 4,
    padding: '4px 8px',
    background: 'none',
    border: 'none',
    color: '#9ca3af',
    minWidth: 50,
    cursor: 'pointer',
  },
  navItemActive: {
    color: '#1f2937',
  },
  navLabel: {
    fontSize: 10,
    whiteSpace: 'nowrap',
  },
}

export default BottomNav
