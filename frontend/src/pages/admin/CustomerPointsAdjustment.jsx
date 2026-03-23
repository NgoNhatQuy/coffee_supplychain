import { useState, useEffect, useCallback } from 'react'
import { getAllUsers } from '../../services/userApi'
import { pointsAdjustmentApi } from '../../services/loyaltyApi'
import { LuSearch, LuPlus, LuMinus, LuSend } from 'react-icons/lu'
import './CustomerPointsAdjustment.css'

function CustomerPointsAdjustment() {
    const [customers, setCustomers] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [messageState, setMessageState] = useState({ text: '', type: '' })
    const [searchInput, setSearchInput] = useState('')
    const [selectedCustomer, setSelectedCustomer] = useState(null)
    const [currentPoints, setCurrentPoints] = useState(0)
    const [adjustmentType, setAdjustmentType] = useState('add')
    const [adjustmentAmount, setAdjustmentAmount] = useState('')
    const [reason, setReason] = useState('')
    const [submitting, setSubmitting] = useState(false)

    const loadCustomers = useCallback(async () => {
        try {
            setLoading(true)
            setError(null)
            const usersData = await getAllUsers()
            setCustomers(usersData || [])
        } catch (err) {
            setError(err.message || 'Không thể tải danh sách')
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

    const handleSelectCustomer = (customer) => {
        setSelectedCustomer(customer)
        setCurrentPoints(3500)
        setAdjustmentAmount('')
        setReason('')
    }

    const getAmountError = () => {
        const amount = parseInt(adjustmentAmount, 10) || 0
        if (!adjustmentAmount) return 'Nhập số điểm'
        if (amount <= 0) return 'Phải > 0'
        if (adjustmentType === 'deduct' && amount > currentPoints) return `Tối đa ${currentPoints}`
        return null
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (!selectedCustomer || !adjustmentAmount || reason.length < 5) return

        try {
            setSubmitting(true)
            await pointsAdjustmentApi.adjustPoints(selectedCustomer.id, {
                adjustmentType: adjustmentType.toUpperCase(),
                amount: parseInt(adjustmentAmount, 10),
                reason: reason.trim(),
            })
            setMessageState({ text: '✓ Thành công', type: 'success' })
            setSelectedCustomer(null)
            setAdjustmentAmount('')
            setReason('')
            setTimeout(() => loadCustomers(), 1000)
        } catch (err) {
            setMessageState({ text: 'Lỗi', type: 'danger' })
        } finally {
            setSubmitting(false)
        }
    }

    const amountError = getAmountError()
    const isFormValid = selectedCustomer && adjustmentAmount && reason.length >= 5 && !amountError

    if (loading) return <div className="cpa-container"><div className="cpa-loading">Đang tải...</div></div>

    return (
        <div className="cpa-container">
            <div className="cpa-header">
                <h1>⭐ Điều chỉnh điểm</h1>
                <p>Cộng hoặc trừ điểm cho khách hàng</p>
            </div>

            {messageState.text && <div className={`cpa-alert cpa-alert-${messageState.type}`}>{messageState.text}</div>}

            <div className="cpa-content">
                <div className="cpa-left">
                    <div className="cpa-search-box">
                        <LuSearch size={18} />
                        <input type="text" placeholder="Tìm..." value={searchInput} onChange={(e) => setSearchInput(e.target.value)} className="cpa-search-input" />
                    </div>
                    <div className="cpa-customer-list">
                        {filteredCustomers.map((customer) => (
                            <div key={customer.id} className={`cpa-customer-item ${selectedCustomer?.id === customer.id ? 'active' : ''}`} onClick={() => handleSelectCustomer(customer)}>
                                <div className="cpa-customer-avatar">{(customer.fullName || '?')[0]}</div>
                                <div className="cpa-customer-info">
                                    <div className="cpa-customer-name">{customer.fullName}</div>
                                    <div className="cpa-customer-email">{customer.email}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="cpa-right">
                    {selectedCustomer ? (
                        <form onSubmit={handleSubmit} className="cpa-form">
                            <div className="cpa-selected-customer">
                                <div className="cpa-selected-avatar">{(selectedCustomer.fullName || '?')[0]}</div>
                                <div className="cpa-selected-info">
                                    <div className="cpa-selected-name">{selectedCustomer.fullName}</div>
                                    <div className="cpa-current-points">Điểm: <strong>{currentPoints}</strong> ⭐</div>
                                </div>
                            </div>

                            <div className="cpa-form-group">
                                <label>Loại</label>
                                <div className="cpa-radio-group">
                                    <label className="cpa-radio-option">
                                        <input type="radio" value="add" checked={adjustmentType === 'add'} onChange={(e) => setAdjustmentType(e.target.value)} />
                                        <span className="cpa-radio-icon add"><LuPlus size={16} /></span>
                                        <span>Cộng</span>
                                    </label>
                                    <label className="cpa-radio-option">
                                        <input type="radio" value="deduct" checked={adjustmentType === 'deduct'} onChange={(e) => setAdjustmentType(e.target.value)} />
                                        <span className="cpa-radio-icon deduct"><LuMinus size={16} /></span>
                                        <span>Trừ</span>
                                    </label>
                                </div>
                            </div>

                            <div className="cpa-form-group">
                                <label>Số điểm</label>
                                <input type="number" placeholder="Nhập" value={adjustmentAmount} onChange={(e) => setAdjustmentAmount(e.target.value)} className={`cpa-input ${amountError ? 'error' : ''}`} min="1" />
                                {amountError && <div className="cpa-error-text">{amountError}</div>}
                            </div>

                            <div className="cpa-form-group">
                                <label>Lý do</label>
                                <textarea placeholder="Tối thiểu 5 ký tự" value={reason} onChange={(e) => setReason(e.target.value)} className="cpa-textarea" rows="3" />
                                <div className="cpa-char-count">{reason.length}/50</div>
                            </div>

                            <button type="submit" disabled={!isFormValid || submitting} className="cpa-submit-btn">
                                <LuSend size={18} />
                                {submitting ? 'Xử lý...' : 'Xác nhận'}
                            </button>
                        </form>
                    ) : (
                        <div className="cpa-empty-state">
                            <div style={{ fontSize: '48px', marginBottom: '16px' }}>👈</div>
                            <h3>Chọn khách hàng</h3>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

export default CustomerPointsAdjustment
