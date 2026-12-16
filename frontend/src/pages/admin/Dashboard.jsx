import { useState, useEffect } from 'react'
import api from '../../api'

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/config/dashboard/stats')
      .then(res => setStats(res.data))
      .catch(e => console.error(e))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="p-8 text-gray-400">加载中...</div>

  const cards = [
    { label: '游戏总数', value: stats.gameCount, icon: '🎮', color: 'from-blue-500 to-blue-700' },
    { label: '用户总数', value: stats.userCount, icon: '👥', color: 'from-green-500 to-green-700' },
    { label: '已支付订单', value: stats.orderCount, icon: '📦', color: 'from-purple-500 to-purple-700' },
    { label: '总收入(象币)', value: stats.revenue, icon: '💰', color: 'from-yellow-500 to-orange-600' },
    { label: '下载总次数', value: stats.downloadCount, icon: '⬇️', color: 'from-cyan-500 to-cyan-700' },
    { label: '热门游戏', value: stats.hotGames, icon: '🔥', color: 'from-red-500 to-red-700' },
    { label: '今日下载', value: stats.todayDownloads, icon: '📥', color: 'from-pink-500 to-pink-700' },
    { label: '今日注册', value: stats.todayUsers, icon: '🆕', color: 'from-indigo-500 to-indigo-700' },
  ]

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-6">📊 仪表盘</h1>
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {cards.map(card => (
          <div key={card.label} className="bg-dark rounded-xl p-5 border border-gray-800">
            <div className="flex items-center justify-between mb-3">
              <span className="text-2xl">{card.icon}</span>
            </div>
            <div className="text-3xl font-bold text-white mb-1">{card.value}</div>
            <div className="text-sm text-gray-400">{card.label}</div>
          </div>
        ))}
      </div>

      <div className="mt-8 bg-dark rounded-xl p-6 border border-gray-800">
        <h2 className="text-lg font-bold mb-4">📈 快速操作</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <a href="/admin/games" className="bg-primary/20 hover:bg-primary/30 text-primary text-center py-3 rounded-lg font-medium transition">
            🎮 管理游戏
          </a>
          <a href="/admin/categories" className="bg-green-500/20 hover:bg-green-500/30 text-green-400 text-center py-3 rounded-lg font-medium transition">
            📁 管理分类
          </a>
          <a href="/admin/orders" className="bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-400 text-center py-3 rounded-lg font-medium transition">
            💰 查看订单
          </a>
          <a href="/" className="bg-gray-500/20 hover:bg-gray-500/30 text-gray-300 text-center py-3 rounded-lg font-medium transition">
            🌐 打开前台
          </a>
        </div>
      </div>
    </div>
  )
}
