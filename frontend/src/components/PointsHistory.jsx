import { useState, useEffect } from 'react'
import { pointsAdjustmentApi } from '../services/loyaltyApi'
import { LuHistory, LuChevronLeft, LuChevronRight } from 'react-icons/lu'
import './PointsHistory.css'

function PointsHistory({ customerId, limit = null }) {
    const [history, setHistory] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [page, setPage] = useState(0)
    const [pageSize] = useState(limit || 10)
    const [totalPages, setTotalPages] = useState(1)

    useEffect(() => {
        if (customerId) {
            loadHistory()
        }
    }, [customerId, page])

    const loadHistory = async () => {
        if (!customerId) return
        try {
            setLoading(true)
            setError(null)
            const response = await pointsAdjustmentApi.getPointsHistory(customerId, {
                page,
                size: pageSize,
            })
            setHistory(response.content || [])
            setTotalPages(response.totalPages || 1)
        } catch (err) {
            setError(err.response?.data?.message || 'Không thể tải lịch sử điểm')
            setHistory([])
        } finally {
            setLoading(false)
        }
    }

    const formatDate = (dateString) => {
        const date = new Date(dateString)
        return date.toLocaleString('vi-VN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
        })
    }

    const getAdjustmentTypeLabel = (type) => {
        const labels = {
            'ADD': 'Cộng',
            'DEDUCT': 'Trừ',
            'EARN': 'Kiếm',
            'REDEEM': 'Đổi',
            'EXPIRE': 'Hết hạn',
            'ADJUST': 'Điều chỉnh',
        }
        return labels[type] || type
    }

    const getAdjustmentTypeColor = (type) => {
        const colors = {
            'ADD': '#2e7d4f',
            'EARN': '#2e7d4f',
            'DEDUCT': '#c0392b',
            'REDEEM': '#c0392b',
            'EXPIRE': '#d4a017',
            'ADJUST': '#2980b9',
        }
        return colors[type] || '#8a7c73'
    }

    if (!customerId) {
        return (
            <div className="ph-empty">
                <p>Chưa chọn khách hàng</p>
            </div>
        )
    }

    if (loading) {
        return (
            <div className="ph-container">
                <div className="ph-loading">Đang tải...</div>
            </div>
        )
    }

    if (error) {
        return (
            <div className="ph-container">
                <div className="ph-error">{error}</div>
            </div>
        )
    }

    if (history.length === 0) {
        return (
            <div className="ph-container">
                <div className="ph-empty">
                    <LuHistory size={32} />
                    <p>Chưa có lịch sử điều chỉnh</p>
                </div>
            </div>
        )
    }

    return (
        <div className="ph-container">
            <div className="ph-table-wrapper">
                <table className="ph-table">
                    <thead>
                        <tr>
                            <th>Ngày giờ</th>
                            <th>Loại</th>
                            <th>Số điểm</th>
                            <th>Trước/Sau</th>
                            <th>Lý do</th>
                            <th>Người thực hiện</th>
                        </tr>
                    </thead>
                    <tbody>
                        {history.map((record) => (
                            <tr key={record.id}>
                                <td className="ph-date">{formatDate(record.createdAt)}</td>
                                <td>
                                    <span
                                        className="ph-badge"
                                        style={{ color: getAdjustmentTypeColor(record.adjustmentType) }}
                                    >
                                        {getAdjustmentTypeLabel(record.adjustmentType)}
                                    </span>
                                </td>
                                <td className={`ph-amount ${record.adjustmentType === 'ADD' || record.adjustmentType === 'EARN' ? 'positive' : 'negative'}`}>
                                    {record.adjustmentType === 'ADD' || record.adjustmentType === 'EARN' ? '+' : '-'}{record.pointsAmount}
                                </td>
                                <td className="ph-balance">
                                    <span className="ph-balance-prev">{record.previousBalance}</span>
                                    <span className="ph-balance-arrow">→</span>
                                    <span className="ph-balance-next">{record.newBalance}</span>
                                </td>
                                <td className="ph-reason">{record.reason || '-'}</td>
                                <td className="ph-adjusted-by">{record.adjustedBy || '-'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {totalPages > 1 && (
                <div className="ph-pagination">
                    <button
                        className="ph-pagination-btn"
                        onClick={() => setPage(Math.max(0, page - 1))}
                        disabled={page === 0}
                    >
                        <LuChevronLeft size={18} />
                    </button>
                    <span className="ph-pagination-info">
                        Trang {page + 1} / {totalPages}
                    </span>
                    <button
                        className="ph-pagination-btn"
                        onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
                        disabled={page >= totalPages - 1}
                    >
                        <LuChevronRight size={18} />
                    </button>
                </div>
            )}
        </div>
    )
}

export default PointsHistory
