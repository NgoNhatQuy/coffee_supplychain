import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { getAuth } from '../services/authStorage'
import { getAllUsers } from '../services/userApi'
import { getAllRoles } from '../services/roleApi'
import { pointsAdjustmentApi } from '../services/loyaltyApi'
import {
  LuUsers,
  LuUserCheck,
  LuLock,
  LuShield,
  LuArrowUpRight,
  LuMail,
  LuUser,
  LuBadgeCheck,
  LuHistory,
  LuSettings,
  LuStar,
} from 'react-icons/lu'

function Home() {
  const auth = getAuth()
  const user = auth?.user || {}
  const isAdmin = (user.roles || []).includes('ROLE_ADMIN')

  const [stats, setStats] = useState({ users: 0, active: 0, locked: 0, roles: 0 })
  const [isLoadingStats, setIsLoadingStats] = useState(isAdmin)
  const [activityFeed, setActivityFeed] = useState([])
  const [isLoadingActivity, setIsLoadingActivity] = useState(isAdmin)

  useEffect(() => {
    let timer

    if (isAdmin) {
      timer = window.setTimeout(() => setIsLoadingStats(true), 0)
      Promise.all([getAllUsers(), getAllRoles()])
        .then(([users, roles]) => {
          const list = users || []
          setStats({
            users: list.length,
            active: list.filter((u) => u.isActive).length,
            locked: list.filter((u) => !u.isActive).length,
            roles: (roles || []).length,
          })
        })
        .catch(() => {})
        .finally(() => setIsLoadingStats(false))
    } else {
      timer = window.setTimeout(() => setIsLoadingStats(false), 0)
    }

    return () => {
      if (timer) window.clearTimeout(timer)
    }
  }, [isAdmin])

  useEffect(() => {
    let timer

    if (!isAdmin) {
      timer = window.setTimeout(() => {
        setActivityFeed([])
        setIsLoadingActivity(false)
      }, 0)
      return () => {
        window.clearTimeout(timer)
      }
    }

    timer = window.setTimeout(() => setIsLoadingActivity(true), 0)
    pointsAdjustmentApi
      .getRecentPointsHistory({ page: 0, size: 5, sort: 'createdAt,desc' })
      .then((pageData) => {
        const records = pageData?.content || []
        setActivityFeed(
          records.map((record) => ({
            key: record.id,
            title: formatAdjustmentTitle(record.adjustmentType),
            detail: formatAdjustmentDetail(record),
            time: formatRelativeTime(record.createdAt),
            icon: LuHistory,
          }))
        )
      })
      .catch(() => {
        setActivityFeed([])
      })
      .finally(() => setIsLoadingActivity(false))

    return () => {
      window.clearTimeout(timer)
    }
  }, [isAdmin])

  const safeUsers = stats.users || 0
  const activeRate = safeUsers > 0 ? Math.round((stats.active / safeUsers) * 100) : 0
  const lockRate = safeUsers > 0 ? Math.round((stats.locked / safeUsers) * 100) : 0
  const riskLevel = lockRate >= 20 ? 'Cao' : lockRate >= 10 ? 'Trung bình' : 'Thấp'

  const quickActions = [
    {
      title: 'Quản lý người dùng',
      description: 'Tạo, khóa hoặc cập nhật trạng thái tài khoản.',
      to: '/admin/users',
      icon: LuUsers,
      tone: 'primary',
    },
    {
      title: 'Phân quyền hệ thống',
      description: 'Kiểm soát vai trò và truy cập theo nghiệp vụ.',
      to: '/admin/roles',
      icon: LuSettings,
      tone: 'info',
    },
    {
      title: 'Điều chỉnh Loyalty',
      description: 'Cập nhật điểm nhanh cho các tình huống đặc biệt.',
      to: '/admin/customer-points-adjustment',
      icon: LuStar,
      tone: 'accent',
    },
  ]

  const commandAlerts = [
    {
      title: 'Tài khoản bị khóa',
      value: stats.locked,
      detail: `Mức rủi ro: ${riskLevel}`,
      tone: lockRate >= 20 ? 'danger' : lockRate >= 10 ? 'warning' : 'success',
    },
    {
      title: 'Tỷ lệ hoạt động',
      value: `${activeRate}%`,
      detail: 'Tỷ lệ thành viên active hiện tại',
      tone: activeRate >= 80 ? 'success' : activeRate >= 60 ? 'warning' : 'danger',
    },
    {
      title: 'Tổng vai trò khả dụng',
      value: stats.roles,
      detail: 'Kiểm soát quyền truy cập hệ thống',
      tone: 'info',
    },
  ]

  const accountPanel = (
    <section className="cf-card account-panel">
      <div className="cf-card-header">
        <h5>Thông tin tài khoản</h5>
        <span className="account-panel-status">
          <LuBadgeCheck size={14} /> Đã xác thực
        </span>
      </div>
      <div className="cf-card-body account-panel-body">
        <div className="account-profile-strip">
          <div className={`account-avatar-glow ${isLoadingStats ? 'skeleton-block' : ''}`}>
            {isLoadingStats ? '' : (user.fullName || user.email || '?').charAt(0).toUpperCase()}
          </div>
          <div>
            {isLoadingStats ? (
              <>
                <div className="skeleton-line account-name-skeleton" />
                <div className="skeleton-line account-caption-skeleton" />
              </>
            ) : (
              <>
                <p className="account-name">{user.fullName || 'Người dùng hệ thống'}</p>
                <p className="account-role-caption">Quản lý truy cập và thông tin nền tảng</p>
              </>
            )}
          </div>
        </div>

        <table className="cf-table">
          <tbody>
            <tr>
              <td className="account-field-label"><LuMail size={15} /> Email</td>
              <td>{isLoadingStats ? <div className="skeleton-line account-table-skeleton" /> : (user.email || '—')}</td>
            </tr>
            <tr>
              <td className="account-field-label"><LuUser size={15} /> Họ tên</td>
              <td>{isLoadingStats ? <div className="skeleton-line account-table-skeleton" /> : (user.fullName || '—')}</td>
            </tr>
            <tr>
              <td className="account-field-label"><LuShield size={15} /> Vai trò</td>
              <td>
                {isLoadingStats ? (
                  <div className="skeleton-line account-table-skeleton" />
                ) : (
                  (user.roles || []).map((r) => (
                    <span key={r} className="cf-badge role account-role-badge">{r}</span>
                  ))
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  )

  return (
    <div className="dashboard-home">
      <section className="dashboard-hero cf-card">
        <div className="cf-card-body dashboard-hero-body">
          <div className="dashboard-hero-intro">
            <span className="dashboard-hero-badge">Admin Control Center</span>
            <h2 className="dashboard-hero-title">Xin chào, {user.fullName || user.email || 'bạn'}</h2>
            <p className="dashboard-hero-subtitle">
              Chào mừng bạn quay trở lại CoffeeFC Dashboard.
            </p>
          </div>
        </div>
      </section>

      {isAdmin && (
        <section className="dashboard-stats-grid">
          {isLoadingStats ? (
            <>
              <article className="stat-card stat-card-warm stat-card-skeleton">
                <div className="stat-icon primary skeleton-block" />
                <div className="stat-info">
                  <div className="skeleton-line skeleton-line-value" />
                  <div className="skeleton-line skeleton-line-text" />
                </div>
                <span className="stat-trend-chip neutral skeleton-chip" />
              </article>
              <article className="stat-card stat-card-fresh stat-card-skeleton">
                <div className="stat-icon success skeleton-block" />
                <div className="stat-info">
                  <div className="skeleton-line skeleton-line-value" />
                  <div className="skeleton-line skeleton-line-text" />
                </div>
                <span className="stat-trend-chip success skeleton-chip" />
              </article>
              <article className="stat-card stat-card-alert stat-card-skeleton">
                <div className="stat-icon danger skeleton-block" />
                <div className="stat-info">
                  <div className="skeleton-line skeleton-line-value" />
                  <div className="skeleton-line skeleton-line-text" />
                </div>
                <span className="stat-trend-chip danger skeleton-chip" />
              </article>
              <article className="stat-card stat-card-sky stat-card-skeleton">
                <div className="stat-icon info skeleton-block" />
                <div className="stat-info">
                  <div className="skeleton-line skeleton-line-value" />
                  <div className="skeleton-line skeleton-line-text" />
                </div>
                <span className="stat-trend-chip info skeleton-chip" />
              </article>
            </>
          ) : (
            <>
              <article className="stat-card stat-card-warm">
                <div className="stat-icon primary"><LuUsers size={22} /></div>
                <div className="stat-info">
                  <h3>{stats.users}</h3>
                  <p>Tổng thành viên</p>
                </div>
                <span className="stat-trend-chip neutral"><LuArrowUpRight size={14} /> Live</span>
              </article>
              <article className="stat-card stat-card-fresh">
                <div className="stat-icon success"><LuUserCheck size={22} /></div>
                <div className="stat-info">
                  <h3>{stats.active}</h3>
                  <p>Đang hoạt động</p>
                </div>
                <span className="stat-trend-chip success">{activeRate}%</span>
              </article>
              <article className="stat-card stat-card-alert">
                <div className="stat-icon danger"><LuLock size={22} /></div>
                <div className="stat-info">
                  <h3>{stats.locked}</h3>
                  <p>Đã bị khóa</p>
                </div>
                <span className="stat-trend-chip danger">{lockRate}%</span>
              </article>
              <article className="stat-card stat-card-sky">
                <div className="stat-icon info"><LuShield size={22} /></div>
                <div className="stat-info">
                  <h3>{stats.roles}</h3>
                  <p>Vai trò</p>
                </div>
                <span className="stat-trend-chip info">Quyền hệ thống</span>
              </article>
            </>
          )}
        </section>
      )}

      {isAdmin ? (
        <section className="dashboard-command-grid">
          <article className="cf-card command-feed-card">
            <div className="cf-card-header">
              <h5>Điều phối vận hành</h5>
              <span className="command-live-pill">LIVE</span>
            </div>

            <div className="cf-card-body command-feed-body">
              <div className="command-feed-section">
                <div className="command-feed-title">Tín hiệu quan trọng</div>
                <div className="command-alert-list">
                  {isLoadingStats ? (
                    <>
                      <div className="command-alert-item skeleton-surface"><div className="skeleton-line account-table-skeleton" /></div>
                      <div className="command-alert-item skeleton-surface"><div className="skeleton-line account-table-skeleton" /></div>
                      <div className="command-alert-item skeleton-surface"><div className="skeleton-line account-table-skeleton" /></div>
                    </>
                  ) : (
                    commandAlerts.map((alert) => (
                      <div key={alert.title} className="command-alert-item">
                        <div className="command-alert-copy">
                          <p>{alert.title}</p>
                          <span>{alert.detail}</span>
                        </div>
                        <span className={`command-alert-value ${alert.tone}`}>{alert.value}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="command-feed-section">
                <div className="command-feed-title">Hoạt động gần đây</div>
                <div className="activity-feed-list">
                  {isLoadingActivity ? (
                    <>
                      <div className="activity-feed-item skeleton-surface"><div className="skeleton-line account-table-skeleton" /></div>
                      <div className="activity-feed-item skeleton-surface"><div className="skeleton-line account-table-skeleton" /></div>
                      <div className="activity-feed-item skeleton-surface"><div className="skeleton-line account-table-skeleton" /></div>
                    </>
                  ) : activityFeed.length === 0 ? (
                    <div className="activity-feed-item">
                      <div className="activity-feed-icon"><LuHistory size={15} /></div>
                      <div className="activity-feed-copy">
                        <p>Chưa có hoạt động điều chỉnh điểm</p>
                        <span>Feed sẽ tự cập nhật khi phát sinh thao tác ADD/DEDUCT.</span>
                      </div>
                      <time>—</time>
                    </div>
                  ) : (
                    activityFeed.map((item) => (
                      <div key={item.key} className="activity-feed-item">
                        <div className="activity-feed-icon"><item.icon size={15} /></div>
                        <div className="activity-feed-copy">
                          <p>{item.title}</p>
                          <span>{item.detail}</span>
                        </div>
                        <time>{item.time}</time>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </article>

          <div className="dashboard-side-stack">
            <article className="cf-card quick-actions-card">
              <div className="cf-card-header">
                <h5>Quick Actions</h5>
              </div>
              <div className="cf-card-body quick-actions-body">
                {isLoadingStats ? (
                  <>
                    <div className="quick-action-link skeleton-surface"><div className="skeleton-line account-table-skeleton" /></div>
                    <div className="quick-action-link skeleton-surface"><div className="skeleton-line account-table-skeleton" /></div>
                    <div className="quick-action-link skeleton-surface"><div className="skeleton-line account-table-skeleton" /></div>
                  </>
                ) : (
                  quickActions.map((action) => (
                    <Link key={action.title} className={`quick-action-link ${action.tone}`} to={action.to}>
                      <div className="quick-action-icon"><action.icon size={16} /></div>
                      <div className="quick-action-copy">
                        <p>{action.title}</p>
                        <span>{action.description}</span>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </article>

            {accountPanel}
          </div>
        </section>
      ) : (
        accountPanel
      )}
    </div>
  )
}

function formatAdjustmentTitle(adjustmentType) {
  const type = String(adjustmentType || '').toUpperCase()
  if (type === 'ADD' || type === 'EARN') return 'Cộng điểm loyalty'
  if (type === 'DEDUCT' || type === 'REDEEM') return 'Trừ điểm loyalty'
  if (type === 'EXPIRE') return 'Điểm hết hạn'
  return 'Điều chỉnh điểm loyalty'
}

function formatAdjustmentDetail(record) {
  const amount = Number(record?.pointsAmount || 0)
  const by = record?.adjustedBy || 'Hệ thống'
  const reason = record?.reason || 'Không có lý do chi tiết'
  const shortReason = reason.length > 48 ? `${reason.slice(0, 48)}...` : reason
  return `${by} đã điều chỉnh ${amount.toLocaleString('vi-VN')} điểm. Lý do: ${shortReason}`
}

function formatRelativeTime(input) {
  if (!input) return '—'

  const target = new Date(input)
  if (Number.isNaN(target.getTime())) return '—'

  const diffInSeconds = Math.floor((Date.now() - target.getTime()) / 1000)
  if (diffInSeconds < 60) return 'Vừa xong'

  const diffInMinutes = Math.floor(diffInSeconds / 60)
  if (diffInMinutes < 60) return `${diffInMinutes} phút trước`

  const diffInHours = Math.floor(diffInMinutes / 60)
  if (diffInHours < 24) return `${diffInHours} giờ trước`

  const diffInDays = Math.floor(diffInHours / 24)
  return `${diffInDays} ngày trước`
}

export default Home
