import { useState, useEffect, useCallback } from 'react'
import { searchCustomers } from '../../services/customerApi'
import { getCustomerLoyalty } from '../../services/customerApi'
import { pointsAdjustmentApi } from '../../services/loyaltyApi'
import { LuSearch, LuSend, LuHistory, LuCrown } from 'react-icons/lu'
import './CustomerPointsAdjustment.css'

const LAST_SELECTED_CUSTOMER_KEY = 'cpa-last-selected-customer-id'

function CustomerPointsAdjustment() {
    const [customers, setCustomers] = useState([])
    const [loading, setLoading] = useState(true)
    const [messageState, setMessageState] = useState({ text: '', type: '' })
    const [searchInput, setSearchInput] = useState('')
    const [selectedCustomer, setSelectedCustomer] = useState(null)
    const [currentPoints, setCurrentPoints] = useState(0)
    const [loyaltyInfo, setLoyaltyInfo] = useState(null)
    const [pointsHistory, setPointsHistory] = useState([])
    const [adjustmentType, setAdjustmentType] = useState('ADD')
    const [adjustmentAmount, setAdjustmentAmount] = useState('')
    const [reason, setReason] = useState('')
    const [submitting, setSubmitting] = useState(false)

    const loadCustomers = useCallback(async () => {
        try {
            setLoading(true)
            const data = await searchCustomers({ page: 0, size: 100 })
            setCustomers(data.content || [])
        } catch (err) {
            setMessageState({
                text: err?.response?.data?.message || err?.message || 'Không thể tải danh sách',
                type: 'danger',
            })
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        loadCustomers()
    }, [loadCustomers])

    const filteredCustomers = customers.filter(c =>
        (c.fullName?.toLowerCase().includes(searchInput.toLowerCase()) || false) ||
        (c.email?.toLowerCase().includes(searchInput.toLowerCase()) || false) ||
        (c.phone?.includes(searchInput) || false)
    )

    const vipCustomers = customers.filter((c) => ['GOLD', 'PLATINUM'].includes(c.loyalty?.tier)).length
    const activeCustomers = customers.filter((c) => c.isActive !== false).length

    const handleSelectCustomer = useCallback(async (customer) => {
        setSelectedCustomer(customer)
        localStorage.setItem(LAST_SELECTED_CUSTOMER_KEY, String(customer.id))
        setAdjustmentAmount('')
        setReason('')
        setPointsHistory([])
        
        try {
            try {
                const loyalty = await getCustomerLoyalty(customer.id)
                setLoyaltyInfo(loyalty)
                setCurrentPoints(loyalty.points || 0)
            } catch {
                // Customer doesn't have loyalty account (admin/manager/staff)
                setMessageState({ 
                    text: `⚠️ Tài khoản "${customer.fullName}" không phải khách hàng thường`, 
                    type: 'warning' 
                })
                setLoyaltyInfo(null)
                setCurrentPoints(0)
                return
            }
            
            try {
                const history = await pointsAdjustmentApi.getPointsHistory(customer.id, { 
                    page: 0, 
                    size: 5 
                })
                setPointsHistory(history.content || [])
            } catch (historyErr) {
                console.error('Error loading points history:', historyErr.response?.data || historyErr.message)
                setPointsHistory([])
            }
        } catch (err) {
            setMessageState({ 
                text: 'Không thể tải thông tin: ' + (err.response?.data?.message || err.message), 
                type: 'danger' 
            })
        }
    }, [])

    useEffect(() => {
        if (!customers.length || selectedCustomer) return

        const lastSelectedId = localStorage.getItem(LAST_SELECTED_CUSTOMER_KEY)
        if (!lastSelectedId) return

        const previousCustomer = customers.find((customer) => String(customer.id) === lastSelectedId)
        if (previousCustomer) {
            handleSelectCustomer(previousCustomer)
        } else {
            localStorage.removeItem(LAST_SELECTED_CUSTOMER_KEY)
        }
    }, [customers, selectedCustomer, handleSelectCustomer])

    const getAmountError = () => {
        const amount = parseInt(adjustmentAmount, 10) || 0
        if (!adjustmentAmount) return 'Nhập số điểm'
        if (amount <= 0) return 'Phải > 0'
        if (adjustmentType === 'DEDUCT' && amount > currentPoints) return `Tối đa ${currentPoints}`
        return null
    }

    const getTierLevel = (tier) => {
        const levels = { 'BRONZE': 0, 'SILVER': 1, 'GOLD': 2, 'PLATINUM': 3 }
        return levels[tier] || -1
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (!selectedCustomer || !adjustmentAmount || reason.trim().length < 10) return

        try {
            setSubmitting(true)
            const amount = parseInt(adjustmentAmount, 10)
            const oldTier = loyaltyInfo?.tier
            
            await pointsAdjustmentApi.adjustPoints(selectedCustomer.id, {
                type: adjustmentType,
                amount: amount,
                reason: reason.trim(),
            })
            
            setAdjustmentAmount('')
            setReason('')
            
            try {
                const loyalty = await getCustomerLoyalty(selectedCustomer.id)
                const newTier = loyalty.tier
                const oldPoints = currentPoints
                const newPoints = loyalty.points || 0
                const tierChanged = oldTier !== newTier && oldTier && newTier
                
                setLoyaltyInfo(loyalty)
                setCurrentPoints(newPoints)
                
                // Build success message - clean and professional
                let message = `${adjustmentType === 'ADD' ? 'Cộng' : 'Trừ'} ${amount} điểm`
                message += ` • ${oldPoints} → ${newPoints}`
                
                if (tierChanged) {
                    const oldLevel = getTierLevel(oldTier)
                    const newLevel = getTierLevel(newTier)
                    if (newLevel > oldLevel) {
                        message += ` • Nâng lên ${newTier}`
                    } else if (newLevel < oldLevel) {
                        message += ` • Hạ xuống ${newTier}`
                    }
                }
                
                // Use warning (red) for deduction, success (green) for addition
                const messageType = adjustmentType === 'ADD' ? 'success' : 'warning'
                setMessageState({ text: message, type: messageType })

                // Reload page once when tier changes so list badges and stats sync immediately.
                if (tierChanged) {
                    localStorage.setItem(LAST_SELECTED_CUSTOMER_KEY, String(selectedCustomer.id))
                    setTimeout(() => {
                        window.location.reload()
                    }, 900)
                }
            } catch {
                // Ignore error if loyalty account doesn't exist
                console.warn('Could not load loyalty info after adjustment')
                setMessageState({ text: 'Cập nhật thành công', type: 'success' })
            }
            
            try {
                const history = await pointsAdjustmentApi.getPointsHistory(selectedCustomer.id, { 
                    page: 0, 
                    size: 5 
                })
                setPointsHistory(history.content || [])
            } catch (historyErr) {
                console.error('Error loading history:', historyErr.response?.data || historyErr.message)
                setPointsHistory([])
            }
        } catch (err) {
            console.error('Adjustment error:', err.response?.data || err.message)
            setMessageState({ 
                text: err.response?.data?.message || err.message || 'Lỗi cập nhật', 
                type: 'danger' 
            })
        } finally {
            setSubmitting(false)
        }
    }

    const amountError = getAmountError()
    const isFormValid = selectedCustomer && adjustmentAmount && reason.trim().length >= 10 && !amountError

    const getTierColor = (tier) => {
        const colors = {
            'BRONZE': '#8a552c',
            'SILVER': '#677485',
            'GOLD': '#b98a16',
            'PLATINUM': '#2f5f75',
        }
        return colors[tier] || '#8a7c73'
    }

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleString('vi-VN')
    }

    const getAdjustmentTypeLabel = (type) => {
        const labels = {
            'ADD': 'Cộng',
            'DEDUCT': 'Trừ',
            'EARN': 'Kiếm',
            'REDEEM': 'Đổi',
            'EXPIRE': 'Hết hạn',
            'ADJUST': 'Điều chỉnh'
        }
        return labels[type] || type
    }

    if (loading) return <div className="cpa-container"><div className="cpa-loading">Đang tải...</div></div>

    return (
        <div className="cpa-container">
            <div className="cpa-header">
                <h1>Khách hàng thân thiết</h1>
                <p>Theo dõi hạng thành viên và điều chỉnh điểm với độ chính xác cao.</p>
                <div className="cpa-header-stats">
                    <div className="cpa-header-chip">
                        <span className="cpa-header-chip-label">Khách hàng</span>
                        <strong>{customers.length}</strong>
                    </div>
                    <div className="cpa-header-chip">
                        <span className="cpa-header-chip-label">Đang hiển thị</span>
                        <strong>{filteredCustomers.length}</strong>
                    </div>
                    <div className="cpa-header-chip cpa-header-chip-vip">
                        <span className="cpa-header-chip-label">VIP</span>
                        <strong>{vipCustomers}</strong>
                    </div>
                    <div className="cpa-header-chip cpa-header-chip-success">
                        <span className="cpa-header-chip-label">Đang hoạt động</span>
                        <strong>{activeCustomers}</strong>
                    </div>
                </div>
            </div>

            {messageState.text && <div className={`cpa-alert cpa-alert-${messageState.type}`}>{messageState.text}</div>}

            <div className="cpa-content">
                <div className="cpa-left">
                    <div className="cpa-search-box">
                        <LuSearch size={18} />
                        <input type="text" placeholder="Tìm..." value={searchInput} onChange={(e) => setSearchInput(e.target.value)} className="cpa-search-input" />
                        {searchInput && (
                            <button
                                type="button"
                                className="cpa-search-clear"
                                onClick={() => setSearchInput('')}
                                title="Xóa tìm kiếm"
                            >
                                Xóa
                            </button>
                        )}
                    </div>
                    <div className="cpa-customer-list">
                        {filteredCustomers.length > 0 ? (
                            filteredCustomers.map((customer) => (
                                <button
                                    key={customer.id}
                                    type="button"
                                    className={`cpa-customer-item ${selectedCustomer?.id === customer.id ? 'active' : ''}`}
                                    onClick={() => handleSelectCustomer(customer)}
                                >
                                    <div className="cpa-customer-avatar">{(customer.fullName || '?')[0]}</div>
                                    <div className="cpa-customer-info">
                                        <div className="cpa-customer-header">
                                            <div className="cpa-customer-name">{customer.fullName}</div>
                                            {customer.loyalty?.tier && (
                                                <LuCrown size={18} color={getTierColor(customer.loyalty.tier)} className="cpa-tier-icon" />
                                            )}
                                        </div>
                                        <div className="cpa-customer-email">{customer.email}</div>
                                        <div className="cpa-customer-meta-row">
                                            <span className={`cpa-customer-tier-badge ${customer.loyalty?.tier ? customer.loyalty.tier.toLowerCase() : 'none'}`}>
                                                {customer.loyalty?.tierDisplayName || customer.loyalty?.tier || 'No Tier'}
                                            </span>
                                            <span className="cpa-customer-meta-dot">•</span>
                                            <span className="cpa-customer-meta-text">{customer.phone || 'Chưa có SĐT'}</span>
                                        </div>
                                    </div>
                                </button>
                            ))
                        ) : (
                            <div className="cpa-list-empty">Không tìm thấy khách hàng phù hợp</div>
                        )}
                    </div>
                </div>

                <div className="cpa-right">
                    {selectedCustomer ? (
                        <form onSubmit={handleSubmit} className="cpa-form">
                            <div className="cpa-selected-customer">
                                <div className="cpa-selected-avatar">{(selectedCustomer.fullName || '?')[0]}</div>
                                <div className="cpa-selected-info">
                                    <div className="cpa-selected-name">{selectedCustomer.fullName}</div>
                                    <div className="cpa-selected-email">{selectedCustomer.email}</div>
                                </div>
                            </div>

                            {loyaltyInfo && (
                                <div className="cpa-loyalty-info">
                                    <div className="cpa-loyalty-header">
                                        <LuCrown size={18} color={getTierColor(loyaltyInfo.tier)} />
                                        <span className="cpa-tier-name" style={{ color: getTierColor(loyaltyInfo.tier) }}>
                                            {loyaltyInfo.tierDisplayName || loyaltyInfo.tier}
                                        </span>
                                    </div>
                                    <div className="cpa-loyalty-stats">
                                        <div className="cpa-stat-item">
                                            <span className="cpa-stat-label">Điểm hiện tại</span>
                                            <span className="cpa-stat-value">{currentPoints}</span>
                                        </div>
                                        <div className="cpa-stat-item">
                                            <span className="cpa-stat-label">Chiết khấu</span>
                                            <span className="cpa-stat-value">{loyaltyInfo.discountPercent || 0}%</span>
                                        </div>
                                        <div className="cpa-stat-item">
                                            <span className="cpa-stat-label">Tổng chi tiêu</span>
                                            <span className="cpa-stat-value">{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(loyaltyInfo.totalSpent || 0)}</span>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {loyaltyInfo && (
                                <div className="cpa-history-section">
                                    <div className="cpa-history-header">
                                        <LuHistory size={16} />
                                        <span>Lịch sử gần đây</span>
                                    </div>
                                    <div className="cpa-history-list">
                                        {pointsHistory && pointsHistory.length > 0 ? (
                                            pointsHistory.map((record, idx) => (
                                            <div key={idx} className="cpa-history-item">
                                                <div className="cpa-history-left">
                                                    <div className="cpa-history-type">{getAdjustmentTypeLabel(record.adjustmentType)}</div>
                                                    <div className="cpa-history-time">{formatDate(record.createdAt)}</div>
                                                </div>
                                                <div className="cpa-history-middle">
                                                    <div className="cpa-history-reason">{record.reason}</div>
                                                </div>
                                                <div className="cpa-history-right">
                                                    <div className={`cpa-history-points ${record.adjustmentType === 'ADD' || record.adjustmentType === 'EARN' ? 'positive' : 'negative'}`}>
                                                        {record.adjustmentType === 'ADD' || record.adjustmentType === 'EARN' ? '+' : '-'}{record.pointsAmount}
                                                    </div>
                                                </div>
                                            </div>
                                            ))
                                        ) : (
                                            <div className="cpa-history-empty">Chưa có lịch sử điều chỉnh</div>
                                        )}
                                    </div>
                                </div>
                            )}

                            <div className="cpa-form-group-row">
                                <div className="cpa-switch-wrapper">
                                    <label className="cpa-switch-label">Loại</label>
                                    <button
                                        type="button"
                                        className={`cpa-switch ${adjustmentType === 'ADD' ? 'add' : 'deduct'}`}
                                        onClick={() => setAdjustmentType(adjustmentType === 'ADD' ? 'DEDUCT' : 'ADD')}
                                        title={adjustmentType === 'ADD' ? 'Cộng điểm' : 'Trừ điểm'}
                                    >
                                        <span className="cpa-switch-circle"></span>
                                    </button>
                                </div>
                                <div className="cpa-form-group cpa-form-group-inline">
                                    <label>Số điểm</label>
                                    <input type="number" placeholder="Nhập" value={adjustmentAmount} onChange={(e) => setAdjustmentAmount(e.target.value)} className={`cpa-input ${amountError ? 'error' : ''}`} min="1" />
                                    {amountError && <div className="cpa-error-text">{amountError}</div>}
                                </div>
                            </div>

                            <div className="cpa-form-group">
                                <label>Lý do</label>
                                <textarea placeholder="Tối thiểu 10 ký tự" value={reason} onChange={(e) => setReason(e.target.value)} className="cpa-textarea" rows="3" />
                                <div className="cpa-char-count">{reason.length}/100</div>
                            </div>

                            <button type="submit" disabled={!isFormValid || submitting} className="cpa-submit-btn">
                                <LuSend size={18} />
                                {submitting ? 'Xử lý...' : 'Xác nhận'}
                            </button>
                        </form>
                    ) : (
                        <div className="cpa-empty-state">
                            <div className="cpa-empty-icon-wrap"><LuCrown size={34} /></div>
                            <h3>Chọn khách hàng để bắt đầu</h3>
                            <p>Xem hạng thành viên, lịch sử điểm và thực hiện điều chỉnh an toàn theo từng giao dịch.</p>
                            <ul className="cpa-empty-checklist">
                                <li>Chọn khách hàng từ danh sách bên trái</li>
                                <li>Kiểm tra tier và điểm hiện tại</li>
                                <li>Nhập lý do tối thiểu 10 ký tự trước khi xác nhận</li>
                            </ul>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

export default CustomerPointsAdjustment
