import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api'
import { useAuth } from '../context/AuthContext'

export default function UserCenter() {
  const { user, logout, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [tab, setTab] = useState('info')
  const [downloads, setDownloads] = useState([])
  const [orders, setOrders] = useState([])
  const [passwordForm, setPasswordForm] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' })
  const [message, setMessage] = useState('')
  const [rechargeData, setRechargeData] = useState(null)
  const [recharging, setRecharging] = useState(null)

  useEffect(() => {
    if (!user) navigate('/login')
  }, [user])

  useEffect(() => {
    if (tab === 'downloads') loadDownloads()
    if (tab === 'orders') loadOrders()
    if (tab === 'recharge') loadRecharge()
  }, [tab])

  const loadRecharge = async () => {
    try {
      const res = await api.get('/orders/recharge-packages')
      setRechargeData(res.data)
    } catch (e) { console.error(e) }
  }

  const handleRecharge = async (idx) => {
    setRecharging(idx)
    try {
      const res = await api.post('/orders/recharge', { package_index: idx })
      const d = res.data
      if (d.pay_enabled) {
        // 真实支付：跳转支付网关
        window.location.href = d.pay_url
      } else if (d.mock_callback_url) {
        // 模拟支付：直接完成（开发模式）
        await fetch(d.mock_callback_url)
        alert(`🎉 充值成功！+${d.coins} 象币`)
        refreshProfile()
        loadRecharge()
      }
    } catch (e) {
      alert('❌ ' + (e.response?.data?.message || e.message || '充值失败'))
    } finally {
      setRecharging(null)
    }
  }

  const loadDownloads = async () => {
    try {
      const res = await api.get('/users/downloads')
      setDownloads(res.data)
    } catch (e) { console.error(e) }
  }

  const loadOrders = async () => {
    try {
      const res = await api.get('/orders/my-orders')
      setOrders(res.data)
    } catch (e) { console.error(e) }
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    setMessage('')
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setMessage('两次密码不一致')
      return
    }
    try {
      await api.put('/auth/password', { oldPassword: passwordForm.oldPassword, newPassword: passwordForm.newPassword })
      setMessage('密码修改成功')
      setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' })
    } catch (e) {
      setMessage(e.message || '修改失败')
    }
  }

  if (!user) return null

  const membershipTypes = { monthly: '月卡会员', yearly: '年卡会员', lifetime: '终身会员', recharge: '🪙 象币充值' }

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* 侧边栏 */}
        <div className="md:col-span-1">
          <div className="bg-dark rounded-lg p-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-14 h-14 bg-gray-700 rounded-full flex items-center justify-center text-2xl">
                {user.avatar ? <img src={user.avatar} className="w-full h-full rounded-full object-cover" /> : '👤'}
              </div>
              <div>
                <div className="font-bold">{user.username}</div>
                {user.membership?.isActive ? (
                  <span className="tag bg-yellow-600 text-yellow-100 text-xs">{user.membership.typeName}</span>
                ) : (
                  <span className="text-xs text-gray-500">普通用户</span>
                )}
              </div>
            </div>
            <div className="border-t border-gray-700 pt-3 mb-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">象币余额</span>
                <span className="text-yellow-400 font-bold">{user.coins}</span>
              </div>
              <Link to="/vip" className="block mt-2 text-center text-sm bg-secondary py-1.5 rounded text-white hover:bg-orange-600">
                充值/开通会员
              </Link>
            </div>
            <nav className="space-y-1">
              {[
                { key: 'info', label: '个人信息' },
                { key: 'recharge', label: '象币充值' },
                { key: 'downloads', label: '下载记录' },
                { key: 'orders', label: '我的订单' },
                { key: 'password', label: '修改密码' }
              ].map(item => (
                <button
                  key={item.key}
                  onClick={() => setTab(item.key)}
                  className={`w-full text-left px-3 py-2 rounded text-sm ${tab === item.key ? 'bg-primary text-white' : 'text-gray-400 hover:bg-gray-800'}`}
                >
                  {item.label}
                </button>
              ))}
              <button onClick={() => { logout(); navigate('/') }} className="w-full text-left px-3 py-2 rounded text-sm text-red-400 hover:bg-gray-800">
                退出登录
              </button>
            </nav>
          </div>
        </div>

        {/* 内容区 */}
        <div className="md:col-span-3">
          <div className="bg-dark rounded-lg p-6">
            {tab === 'info' && (
              <div>
                <h2 className="text-xl font-bold mb-4">个人信息</h2>
                <div className="space-y-3">
                  <div className="flex">
                    <span className="w-24 text-gray-400">用户名：</span>
                    <span>{user.username}</span>
                  </div>
                  <div className="flex">
                    <span className="w-24 text-gray-400">邮箱：</span>
                    <span>{user.email || '未设置'}</span>
                  </div>
                  <div className="flex">
                    <span className="w-24 text-gray-400">手机号：</span>
                    <span>{user.phone || '未设置'}</span>
                  </div>
                  <div className="flex">
                    <span className="w-24 text-gray-400">会员状态：</span>
                    {user.membership?.isActive ? (
                      <span className="text-yellow-400">{user.membership.typeName}
                        {user.membership.expiresAt && ` (到期: ${new Date(user.membership.expiresAt).toLocaleDateString()})`}
                      </span>
                    ) : (
                      <span className="text-gray-500">非会员</span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {tab === 'recharge' && (
              <div>
                <h2 className="text-xl font-bold mb-4">象币充值</h2>
                {!rechargeData ? (
                  <p className="text-gray-500">加载中...</p>
                ) : !rechargeData.enabled ? (
                  <p className="text-gray-400 text-center py-10">象币充值暂未开放</p>
                ) : (
                  <div>
                    <div className="flex items-center justify-between mb-5 p-4 bg-gray-800/60 rounded-lg">
                      <div className="text-sm text-gray-400">
                        当前余额：<span className="text-yellow-400 font-bold text-lg">{user.coins}</span> 象币
                      </div>
                      <div className="text-xs text-gray-500">
                        充值比例 1元 ≈ {rechargeData.exchange_rate} 象币
                      </div>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {rechargeData.packages.map((p, i) => (
                        <button
                          key={i}
                          onClick={() => handleRecharge(i)}
                          disabled={recharging === i}
                          className="relative bg-gradient-to-b from-dark to-[#141428] border border-gray-700 hover:border-yellow-500/60 rounded-xl p-4 text-center transition-all hover:scale-[1.03] disabled:opacity-50"
                        >
                          {p.tag && (
                            <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-yellow-500 text-black text-xs font-bold px-2 py-0.5 rounded-full whitespace-nowrap">
                              {p.tag}
                            </span>
                          )}
                          <div className="text-2xl font-black text-yellow-400 mt-1">{p.coins}</div>
                          <div className="text-xs text-gray-500 mb-2">象币</div>
                          <div className="text-sm text-white font-bold">¥ {p.amount}</div>
                          <div className="text-xs text-primary mt-1.5">
                            {recharging === i ? '创建订单...' : '立即充值'}
                          </div>
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-gray-600 mt-4">
                      💡 象币可用于开通会员（/vip 页面）。充值即时到账，可在「我的订单」查看记录。
                    </p>
                  </div>
                )}
              </div>
            )}

            {tab === 'downloads' && (
              <div>
                <h2 className="text-xl font-bold mb-4">下载记录</h2>
                {downloads.length === 0 ? (
                  <p className="text-gray-400 text-center py-10">暂无下载记录</p>
                ) : (
                  <div className="space-y-2">
                    {downloads.map(dl => (
                      <div key={dl.id} className="flex items-center justify-between p-3 bg-gray-800 rounded">
                        <Link to={`/game/${dl.slug || dl.game_id}`} className="hover:text-primary">
                          {dl.title}
                        </Link>
                        <span className="text-sm text-gray-500">{new Date(dl.created_at).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'orders' && (
              <div>
                <h2 className="text-xl font-bold mb-4">我的订单</h2>
                {orders.length === 0 ? (
                  <p className="text-gray-400 text-center py-10">暂无订单</p>
                ) : (
                  <div className="space-y-2">
                    {orders.map(order => (
                      <div key={order.id} className="flex items-center justify-between p-3 bg-gray-800 rounded">
                        <div>
                          <div className="font-medium">
                            {membershipTypes[order.order_type === 'recharge' ? 'recharge' : order.membership_type] || order.membership_type}
                            {order.order_type === 'recharge' && order.coins_amount > 0 && (
                              <span className="text-xs text-yellow-400 ml-2">+{order.coins_amount} 币</span>
                            )}
                          </div>
                          <div className="text-xs text-gray-500">{new Date(order.created_at).toLocaleString()}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-yellow-400">
                            {order.order_type === 'recharge' ? `¥${order.amount}` : `${order.amount} 象币`}
                          </div>
                          <span className={`tag text-xs ${order.status === 'paid' ? 'bg-green-600 text-white' : 'bg-gray-600 text-gray-300'}`}>
                            {order.status === 'paid' ? '已支付' : '待支付'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'password' && (
              <div>
                <h2 className="text-xl font-bold mb-4">修改密码</h2>
                {message && <div className={`mb-4 px-4 py-2 rounded text-sm ${message.includes('成功') ? 'bg-green-900/50 text-green-300' : 'bg-red-900/50 text-red-300'}`}>{message}</div>}
                <form onSubmit={handleChangePassword} className="space-y-4 max-w-sm">
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">原密码</label>
                    <input type="password" value={passwordForm.oldPassword} onChange={(e) => setPasswordForm({ ...passwordForm, oldPassword: e.target.value })} className="w-full bg-gray-800 px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" required />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">新密码</label>
                    <input type="password" value={passwordForm.newPassword} onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })} className="w-full bg-gray-800 px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" required />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">确认新密码</label>
                    <input type="password" value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })} className="w-full bg-gray-800 px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" required />
                  </div>
                  <button type="submit" className="btn-primary">确认修改</button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
