import { useEffect, useState } from 'react'
import api from '../../api'
import Pagination from '../../components/Pagination'

export default function AdminUsers() {
  const [list, setList] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [keyword, setKeyword] = useState('')
  const [role, setRole] = useState('')
  const [loading, setLoading] = useState(true)
  const [detail, setDetail] = useState(null)   // 详情弹窗数据
  const [editUser, setEditUser] = useState(null) // 编辑弹窗（象币/角色/状态）
  const [toast, setToast] = useState('')
  const pageSize = 15

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2500) }

  const load = async () => {
    setLoading(true)
    try {
      const res = await api.get('/users', { params: { page, pageSize, keyword: keyword || undefined, role: role || undefined } })
      setList(res.data.list)
      setTotal(res.data.total)
    } catch (e) { console.error(e) }
    setLoading(false)
  }
  useEffect(() => { load() }, [page, role])

  const search = () => { setPage(1); load() }

  const openDetail = async (id) => {
    try {
      const res = await api.get(`/users/${id}/detail`)
      setDetail(res.data)
    } catch (e) { alert(e.message || '加载失败') }
  }

  const saveEdit = async () => {
    try {
      await api.put(`/users/${editUser.id}/coins`, { coins: Number(editUser.coins) })
      await api.put(`/users/${editUser.id}/role`, { role: editUser.role })
      await api.put(`/users/${editUser.id}/status`, { status: Number(editUser.status) })
      showToast('✅ 用户已更新')
      setEditUser(null)
      load()
    } catch (e) { alert(e.message || '保存失败') }
  }

  const remove = async (u) => {
    if (!confirm(`确定删除用户「${u.username}」？此操作不可恢复！`)) return
    try {
      await api.delete(`/users/${u.id}`)
      showToast('✅ 已删除')
      load()
    } catch (e) { alert(e.message || '删除失败') }
  }

  const totalPages = Math.ceil(total / pageSize)
  const roleNames = { user: '用户', admin: '管理员' }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">用户管理</h1>
          <p className="text-sm text-gray-500 mt-1">共 {total} 个用户</p>
        </div>
      </div>

      {/* 搜索栏 */}
      <div className="flex gap-3 mb-5">
        <input
          value={keyword}
          onChange={e => setKeyword(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && search()}
          placeholder="搜索用户名 / 邮箱 / 手机号"
          className="bg-dark border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white w-72 focus:border-primary focus:outline-none"
        />
        <select value={role} onChange={e => { setRole(e.target.value); setPage(1) }}
          className="bg-dark border border-gray-700 rounded-lg px-3 py-2.5 text-sm text-white focus:border-primary focus:outline-none">
          <option value="">全部角色</option>
          <option value="user">用户</option>
          <option value="admin">管理员</option>
        </select>
        <button onClick={search} className="bg-primary hover:bg-blue-600 text-white px-5 py-2.5 rounded-lg text-sm">
          🔍 搜索
        </button>
      </div>

      {/* 用户表格 */}
      <div className="bg-dark rounded-xl border border-gray-800 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-black/30 text-gray-400">
              <th className="text-left p-4">ID</th>
              <th className="text-left p-4">用户</th>
              <th className="text-left p-4">联系方式</th>
              <th className="text-right p-4">象币</th>
              <th className="text-center p-4">角色</th>
              <th className="text-center p-4">状态</th>
              <th className="text-left p-4">注册时间</th>
              <th className="text-right p-4">操作</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="8" className="text-center py-10 text-gray-500">加载中...</td></tr>
            ) : list.length === 0 ? (
              <tr><td colSpan="8" className="text-center py-10 text-gray-500">暂无用户</td></tr>
            ) : list.map(u => (
              <tr key={u.id} className="border-t border-gray-800/60 hover:bg-black/20">
                <td className="p-4 text-gray-500">#{u.id}</td>
                <td className="p-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center text-sm shrink-0">
                      {u.avatar ? <img src={u.avatar} className="w-full h-full rounded-full object-cover" /> : '👤'}
                    </div>
                    <span className="text-white font-medium">{u.username}</span>
                  </div>
                </td>
                <td className="p-4 text-gray-400 text-xs">
                  {u.email && <div>{u.email}</div>}
                  {u.phone && <div>{u.phone}</div>}
                  {!u.email && !u.phone && <span className="text-gray-600">—</span>}
                </td>
                <td className="p-4 text-right text-yellow-400 font-bold">{u.coins}</td>
                <td className="p-4 text-center">
                  <span className={`text-xs px-2 py-1 rounded-full ${u.role === 'admin' ? 'bg-purple-500/20 text-purple-300' : 'bg-gray-700 text-gray-300'}`}>
                    {roleNames[u.role] || u.role}
                  </span>
                </td>
                <td className="p-4 text-center">
                  <span className={`text-xs px-2 py-1 rounded-full ${u.status === 1 ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                    {u.status === 1 ? '正常' : '禁用'}
                  </span>
                </td>
                <td className="p-4 text-gray-500 text-xs">{new Date(u.created_at).toLocaleDateString()}</td>
                <td className="p-4 text-right whitespace-nowrap">
                  <button onClick={() => openDetail(u.id)} className="text-primary hover:text-blue-400 text-xs mr-3">详情</button>
                  <button onClick={() => setEditUser({ ...u })} className="text-yellow-400 hover:text-yellow-300 text-xs mr-3">编辑</button>
                  <button onClick={() => remove(u)} className="text-red-400 hover:text-red-300 text-xs">删除</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 分页 */}
      <Pagination page={page} total={total} pageSize={pageSize} onChange={setPage} />

      {/* ====== 用户详情弹窗 ====== */}
      {detail && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={() => setDetail(null)}>
          <div className="bg-dark rounded-2xl border border-gray-700 w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-white">用户详情</h2>
              <button onClick={() => setDetail(null)} className="text-gray-400 hover:text-white text-xl">✕</button>
            </div>

            {/* 基本信息 */}
            <div className="flex items-center gap-4 mb-5">
              <div className="w-16 h-16 bg-gray-700 rounded-full flex items-center justify-center text-3xl">
                {detail.user.avatar ? <img src={detail.user.avatar} className="w-full h-full rounded-full object-cover" /> : '👤'}
              </div>
              <div>
                <div className="text-xl font-bold text-white flex items-center gap-2">
                  {detail.user.username}
                  <span className={`text-xs px-2 py-0.5 rounded-full ${detail.user.role === 'admin' ? 'bg-purple-500/20 text-purple-300' : 'bg-gray-700 text-gray-300'}`}>
                    {roleNames[detail.user.role]}
                  </span>
                </div>
                <div className="text-sm text-gray-500 mt-0.5">
                  注册于 {new Date(detail.user.created_at).toLocaleString()} · ID #{detail.user.id}
                </div>
                <div className="text-sm text-gray-400 mt-0.5">
                  {detail.user.email || '未设邮箱'} {detail.user.phone && `· ${detail.user.phone}`}
                </div>
              </div>
            </div>

            {/* 统计卡片 */}
            <div className="grid grid-cols-4 gap-3 mb-5">
              {[
                { label: '象币余额', value: detail.user.coins, color: 'text-yellow-400' },
                { label: '订单数', value: detail.stats.orderCount, color: 'text-blue-400' },
                { label: '消费金额', value: `¥${detail.stats.paidAmount}`, color: 'text-green-400' },
                { label: '下载次数', value: detail.stats.downloadCount, color: 'text-purple-400' },
              ].map(s => (
                <div key={s.label} className="bg-darker rounded-lg p-3 text-center">
                  <div className={`text-lg font-bold ${s.color}`}>{s.value}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>

            {/* 会员状态 */}
            <div className="bg-darker rounded-lg p-4 mb-5">
              <div className="text-sm text-gray-400">会员状态</div>
              {detail.membership ? (
                <div className="text-white mt-1">
                  {{ monthly: '🌟 月卡会员', yearly: '⭐ 年卡会员', lifetime: '👑 终身会员' }[detail.membership.membership_type] || detail.membership.membership_type}
                  <span className="text-xs text-gray-500 ml-2">
                    {new Date(detail.membership.expires_at).getFullYear() > 2200 ? '永久有效' : `到期: ${new Date(detail.membership.expires_at).toLocaleString()}`}
                  </span>
                </div>
              ) : (
                <div className="text-gray-500 mt-1 text-sm">非会员</div>
              )}
            </div>

            {/* 最近订单 */}
            <div className="mb-4">
              <h3 className="text-sm font-medium text-gray-300 mb-2">最近订单</h3>
              {detail.recentOrders.length === 0 ? (
                <p className="text-xs text-gray-600">暂无订单</p>
              ) : detail.recentOrders.map(o => (
                <div key={o.id} className="flex justify-between text-xs py-2 border-b border-gray-800">
                  <span className="text-gray-300">
                    {o.order_type === 'recharge' ? `🪙 充值 +${o.coins_amount}币` : o.membership_type}
                  </span>
                  <span className="text-gray-500">{o.amount} · {o.status === 'paid' ? '✅已支付' : '⏳待支付'}</span>
                </div>
              ))}
            </div>

            {/* 最近下载 */}
            <div>
              <h3 className="text-sm font-medium text-gray-300 mb-2">最近下载</h3>
              {detail.recentDownloads.length === 0 ? (
                <p className="text-xs text-gray-600">暂无下载</p>
              ) : detail.recentDownloads.map(d => (
                <div key={d.id} className="flex justify-between text-xs py-2 border-b border-gray-800">
                  <span className="text-gray-300">{d.title || `游戏 #${d.game_id}`}</span>
                  <span className="text-gray-500">{new Date(d.created_at).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ====== 编辑用户弹窗 ====== */}
      {editUser && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={() => setEditUser(null)}>
          <div className="bg-dark rounded-2xl border border-gray-700 w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-white">编辑用户：{editUser.username}</h2>
              <button onClick={() => setEditUser(null)} className="text-gray-400 hover:text-white text-xl">✕</button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1.5">象币余额</label>
                <input type="number" value={editUser.coins}
                  onChange={e => setEditUser({ ...editUser, coins: e.target.value })}
                  className="w-full bg-darker border border-gray-700 rounded-lg px-3 py-2.5 text-white text-sm focus:border-primary focus:outline-none" />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1.5">角色</label>
                <select value={editUser.role} onChange={e => setEditUser({ ...editUser, role: e.target.value })}
                  className="w-full bg-darker border border-gray-700 rounded-lg px-3 py-2.5 text-white text-sm focus:border-primary focus:outline-none">
                  <option value="user">用户</option>
                  <option value="admin">管理员</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1.5">状态</label>
                <select value={editUser.status} onChange={e => setEditUser({ ...editUser, status: e.target.value })}
                  className="w-full bg-darker border border-gray-700 rounded-lg px-3 py-2.5 text-white text-sm focus:border-primary focus:outline-none">
                  <option value={1}>正常</option>
                  <option value={0}>禁用</option>
                </select>
              </div>
              <button onClick={saveEdit}
                className="w-full bg-primary hover:bg-blue-600 text-white py-2.5 rounded-lg text-sm font-medium">
                💾 保存修改
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 bg-green-600 text-white px-5 py-3 rounded-lg shadow-lg z-50">{toast}</div>
      )}
    </div>
  )
}
