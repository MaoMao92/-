import { useState, useEffect } from 'react'
import api from '../../api'
import Pagination from '../../components/Pagination'

export default function AdminOrders() {
  const [orders, setOrders] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)

  useEffect(() => { loadData() }, [page])

  const loadData = async () => {
    try {
      const res = await api.get('/orders/admin/list', { params: { page, pageSize: 20 } })
      setOrders(res.data.list)
      setTotal(res.data.total)
    } catch (e) { console.error(e) }
  }

  const typeMap = { monthly: '月卡', yearly: '年卡', lifetime: '终身' }
  const statusMap = { pending: '待支付', paid: '已支付', cancelled: '已取消' }
  const statusColor = { pending: 'text-yellow-400', paid: 'text-green-400', cancelled: 'text-gray-500' }

  const totalPages = Math.ceil(total / 20)

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">💰 订单管理</h1>
      </div>

      <div className="bg-dark rounded-xl border border-gray-800 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-800/50">
            <tr className="text-gray-400">
              <th className="px-4 py-3 text-left">ID</th>
              <th className="px-4 py-3 text-left">用户</th>
              <th className="px-4 py-3 text-left">套餐</th>
              <th className="px-4 py-3 text-center">金额</th>
              <th className="px-4 py-3 text-center">状态</th>
              <th className="px-4 py-3 text-left">支付时间</th>
              <th className="px-4 py-3 text-left">到期时间</th>
              <th className="px-4 py-3 text-left">创建时间</th>
            </tr>
          </thead>
          <tbody>
            {orders.map(o => (
              <tr key={o.id} className="border-t border-gray-800 hover:bg-gray-800/30">
                <td className="px-4 py-3 text-gray-400">#{o.id}</td>
                <td className="px-4 py-3 font-medium">{o.username || '-'}</td>
                <td className="px-4 py-3">{typeMap[o.membership_type] || o.membership_type}</td>
                <td className="px-4 py-3 text-center text-yellow-400">{o.amount}</td>
                <td className={`px-4 py-3 text-center ${statusColor[o.status] || ''}`}>{statusMap[o.status] || o.status}</td>
                <td className="px-4 py-3 text-gray-400">{o.paid_at || '-'}</td>
                <td className="px-4 py-3 text-gray-400">{o.expires_at || '-'}</td>
                <td className="px-4 py-3 text-gray-400">{o.created_at}</td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr><td colSpan="8" className="px-4 py-12 text-center text-gray-500">暂无订单</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} total={total} pageSize={20} onChange={setPage} />
    </div>
  )
}
