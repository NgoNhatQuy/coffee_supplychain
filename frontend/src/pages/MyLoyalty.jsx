import { useEffect, useMemo, useState } from 'react'
import { getMyLoyalty } from '../services/customerApi'
import { getAuth } from '../services/authStorage'
import PointsHistory from '../components/PointsHistory'
import { LuBadgePercent, LuCircleDollarSign, LuCrown } from 'react-icons/lu'

const TIER_LABELS = {
  BRONZE: 'Đồng',
  SILVER: 'Bạc',
  GOLD: 'Vàng',
  PLATINUM: 'Bạch kim',
}

const TIER_ORDER = ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM']

const TIER_THEME = {
  BRONZE: {
    accent: '#8a552c',
    soft: 'rgba(138, 85, 44, 0.14)',
    gradient: 'linear-gradient(135deg, #b47a4c, #7d4d27)',
  },
  SILVER: {
    accent: '#677485',
    soft: 'rgba(103, 116, 133, 0.14)',
    gradient: 'linear-gradient(135deg, #95a2b5, #677485)',
  },
  GOLD: {
    accent: '#b98a16',
    soft: 'rgba(185, 138, 22, 0.14)',
    gradient: 'linear-gradient(135deg, #e2b73b, #b98a16)',
  },
  PLATINUM: {
    accent: '#2f5f75',
    soft: 'rgba(47, 95, 117, 0.14)',
    gradient: 'linear-gradient(135deg, #4f8ba6, #2f5f75)',
  },
}

const formatCurrency = (value) => {
  const amount = Number(value || 0)
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount)
}

function MyLoyalty() {
  const auth = getAuth()
  const roles = auth?.user?.roles || []
  const canViewLoyalty = roles.some((role) => ['ROLE_CUSTOMER', 'ROLE_USER'].includes(role))

  const [loading, setLoading] = useState(true)
  const [loyalty, setLoyalty] = useState(null)
  const [message, setMessage] = useState({ text: '', type: '' })

  useEffect(() => {
    if (!canViewLoyalty) {
      setLoading(false)
      setMessage({ text: '', type: '' })
      return
    }

    let active = true

    const loadMyLoyalty = async () => {
      setLoading(true)
      setMessage({ text: '', type: '' })
      try {
        const data = await getMyLoyalty()
        if (!active) return
        setLoyalty(data)
      } catch (err) {
        if (!active) return
        setMessage({ text: err.response?.data?.message || 'Không thể tải thông tin tích điểm.', type: 'danger' })
      } finally {
        if (active) setLoading(false)
      }
    }

    loadMyLoyalty()
    return () => {
      active = false
    }
  }, [canViewLoyalty])

  const tierCode = loyalty?.tier || 'BRONZE'
  const tierName = TIER_LABELS[tierCode] || loyalty?.tierDisplayName || tierCode
  const points = Number(loyalty?.points || 0)
  const tierTheme = TIER_THEME[tierCode] || TIER_THEME.BRONZE

  const nextTierInfo = useMemo(() => {
    const idx = TIER_ORDER.indexOf(tierCode)
    if (idx < 0 || idx >= TIER_ORDER.length - 1) {
      return { nextTierLabel: null, pointsToNextTier: 0 }
    }

    const nextTierCode = TIER_ORDER[idx + 1]
    const pointsToNextTier = Math.max(0, Number(loyalty?.pointsToNextTier ?? 0))

    return {
      nextTierLabel: TIER_LABELS[nextTierCode] || nextTierCode,
      pointsToNextTier,
    }
  }, [tierCode, loyalty?.pointsToNextTier])

  const progress = useMemo(() => {
    if (!loyalty) return 0

    if (!nextTierInfo.nextTierLabel) return 100

    const totalWindow = points + nextTierInfo.pointsToNextTier
    if (totalWindow <= 0) return 0

    const ratio = (points / totalWindow) * 100
    return Math.max(0, Math.min(100, ratio))
  }, [loyalty, nextTierInfo.nextTierLabel, nextTierInfo.pointsToNextTier, points])

  const currentTierIndex = TIER_ORDER.indexOf(tierCode)
  const nextTargetPoints = nextTierInfo.nextTierLabel
    ? points + nextTierInfo.pointsToNextTier
    : points

  const statCards = [
    {
      label: 'Ưu đãi giảm giá',
      value: `${Number(loyalty?.discountPercent || 0)}%`,
      icon: <LuBadgePercent size={18} />,
    },
    {
      label: 'Tổng chi tiêu',
      value: formatCurrency(loyalty?.totalSpent),
      icon: <LuCircleDollarSign size={18} />,
    },
  ]

  if (!canViewLoyalty) {
    return null
  }

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--cf-text-muted)' }}>Đang tải thông tin tích điểm...</div>
  }

  return (
    <div style={{ maxWidth: 980, display: 'grid', gap: '1rem' }}>
      {message.text && (
        <div className={`cf-alert ${message.type}`}>
          <span>{message.text}</span>
          <button className="cf-alert-close" onClick={() => setMessage({ text: '', type: '' })}>x</button>
        </div>
      )}

      <div className="cf-card" style={{ marginBottom: '1rem' }}>
        <div
          className="cf-card-body"
          style={{
            background: `radial-gradient(circle at 88% 25%, ${tierTheme.soft}, transparent 40%), linear-gradient(165deg, #fff, #f8f2ed)`,
            borderBottom: '1px solid var(--cf-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ fontSize: '0.78rem', color: 'var(--cf-text-muted)', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Tổng quan hạng thành viên
            </div>
            <h4 style={{ margin: 0, color: 'var(--cf-text)', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <LuCrown size={20} color={tierTheme.accent} />
              Thành viên hạng {tierName}
            </h4>
            <div style={{ marginTop: '0.4rem', color: 'var(--cf-text-muted)', fontSize: '0.9rem' }}>
              {nextTierInfo.nextTierLabel
                ? `Còn ${nextTierInfo.pointsToNextTier} điểm để lên ${nextTierInfo.nextTierLabel}`
                : 'Bạn đang ở hạng cao nhất.'}
            </div>
          </div>

          <div
            style={{
              background: tierTheme.gradient,
              color: '#fff',
              borderRadius: 16,
              minWidth: 210,
              padding: '0.9rem 1rem',
              boxShadow: '0 8px 18px rgba(46, 29, 18, 0.16)',
            }}
          >
            <div style={{ opacity: 0.9, fontSize: '0.78rem' }}>Số điểm hiện tại:</div>
            <div style={{ fontSize: '2rem', lineHeight: 1.1, fontWeight: 800, marginTop: '0.25rem' }}>{points}</div>
          </div>
        </div>
        <div className="cf-card-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
          {statCards.map((item) => (
            <div
              key={item.label}
              style={{
                border: '1px solid var(--cf-border)',
                borderRadius: 14,
                padding: '0.85rem 0.9rem',
                background: '#fff',
                minHeight: 96,
              }}
            >
              <div style={{ display: 'inline-flex', width: 32, height: 32, borderRadius: 10, background: tierTheme.soft, color: tierTheme.accent, alignItems: 'center', justifyContent: 'center', marginBottom: '0.45rem' }}>
                {item.icon}
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--cf-text-muted)' }}>{item.label}</div>
              <div style={{ marginTop: '0.22rem', fontSize: '1.55rem', lineHeight: 1.2, fontWeight: 700, color: 'var(--cf-text)' }}>{item.value}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="cf-card">
        <div className="cf-card-header">
          <h5>Tiến độ lên hạng</h5>
        </div>
        <div className="cf-card-body" style={{ display: 'grid', gap: '0.85rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.84rem', color: 'var(--cf-text-muted)' }}>
            <span>Hiện tại: {points} điểm</span>
            <span style={{ fontWeight: 600, color: tierTheme.accent }}>
              {nextTierInfo.nextTierLabel
                ? `${nextTargetPoints} điểm — ${nextTierInfo.nextTierLabel}`
                : '✓ Hạng cao nhất'}
            </span>
          </div>
          <div style={{ height: 10, width: '100%', borderRadius: 999, background: '#eadfd5', overflow: 'hidden' }}>
            <div
              style={{
                height: '100%',
                width: `${progress}%`,
                background: tierTheme.gradient,
                transition: 'width 400ms ease',
              }}
            />
          </div>

          {nextTierInfo.nextTierLabel && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              background: tierTheme.soft,
              border: `1px solid ${tierTheme.accent}33`,
              borderRadius: 10,
              padding: '0.6rem 0.9rem',
            }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: tierTheme.accent, flexShrink: 0 }} />
              <span style={{ fontSize: '0.88rem', color: 'var(--cf-text)' }}>
                Cần thêm
                {' '}<strong style={{ color: tierTheme.accent, fontSize: '1rem' }}>{nextTierInfo.pointsToNextTier} điểm</strong>{' '}
                để lên hạng <strong>{nextTierInfo.nextTierLabel}</strong>
                {' '}({points}/{nextTargetPoints} điểm)
              </span>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.6rem' }}>
            {TIER_ORDER.map((tier, index) => {
              const isReached = index <= currentTierIndex
              const tone = TIER_THEME[tier] || TIER_THEME.BRONZE

              return (
                <div
                  key={tier}
                  style={{
                    borderRadius: 12,
                    border: '1px solid var(--cf-border)',
                    padding: '0.62rem 0.7rem',
                    background: isReached ? tone.soft : '#fff',
                    display: 'grid',
                    gap: '0.15rem',
                  }}
                >
                  <div style={{ fontSize: '0.76rem', color: isReached ? tone.accent : 'var(--cf-text-muted)', fontWeight: 700 }}>
                    {TIER_LABELS[tier]}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--cf-text-muted)' }}>
                    {isReached ? 'Đã đạt' : 'Chưa đạt'}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <div className="cf-card">
        <div className="cf-card-header">
          <h5>Lịch sử điều chỉnh điểm</h5>
        </div>
        <div className="cf-card-body">
          <PointsHistory useMyHistory limit={10} />
        </div>
      </div>
    </div>
  )
}

export default MyLoyalty
