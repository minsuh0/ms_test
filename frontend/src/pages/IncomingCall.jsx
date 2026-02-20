/**
 * @file pages/IncomingCall.jsx
 * @description 전화 수신 페이지 → 홈으로 리다이렉트 + 팝업 트리거
 * (이제 전체 화면 대신 상단 배너 팝업 사용)
 */

import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

function IncomingCall() {
  const navigate = useNavigate()

  useEffect(() => {
    // 이벤트 발송하여 상단 배너 팝업 표시
    window.dispatchEvent(new CustomEvent('scheduledCallTrigger', {
      detail: { schedule: { type: 'redirect' } }
    }))

    // 홈으로 리다이렉트
    navigate('/', { replace: true })
  }, [navigate])

  return null
}

export default IncomingCall
