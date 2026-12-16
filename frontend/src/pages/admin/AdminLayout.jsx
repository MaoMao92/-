import { useEffect } from 'react'
import { Outlet, Navigate, Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export default function AdminLayout() {
  const { user, logout, loading } = useAuth()
  const location = useLocation()

  useEffect(() => {
    if (!loading && user && user.role !== 'admin') {
      logout()
    }
  }, [user, loading])

  if (loading) {
    return <div className="min-h-screen bg-darker flex items-center justify-center text-gray-400">加载中...</div>
  }

  if (!user || user.role !== 'admin') {
    return <Navigate to="/admin/login" replace />
  }

  const menu = [
    { path: '/admin/dashboard', icon: '📊', label: '仪表盘' },
    { path: '/admin/games', icon: '🎮', label: '游戏管理' },
    { path: '/admin/categories', icon: '📁', label: '分类管理' },
    { path: '/admin/orders', icon: '💰', label: '订单管理' },
    { path: '/admin/users', icon: '👥', label: '用户管理' },
    { path: '/admin/settings', icon: '⚙️', label: '系统设置' },
  ]

  return (
    <div className="min-h-screen bg-darker flex">
      {/* 侧边栏 */}
      <aside className="w-64 bg-dark border-r border-gray-800 flex flex-col">
        <div className="p-6 border-b border-gray-800">
          <h1 className="text-xl font-bold gradient-text">🎮 管理后台</h1>
          <p className="text-xs text-gray-500 mt-1">游戏资源站</p>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {menu.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-lg transition ${
                location.pathname.startsWith(item.path)
                  ? 'bg-primary/20 text-primary font-medium'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              }`}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-gray-800">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-sm font-bold">
              {user.username?.[0]?.toUpperCase()}
            </div>
            <div>
              <div className="text-sm font-medium">{user.username}</div>
              <div className="text-xs text-gray-500">管理员</div>
            </div>
          </div>
          <button
            onClick={logout}
            className="w-full text-sm text-gray-400 hover:text-white py-2 border border-gray-700 rounded-lg hover:border-gray-600 transition"
          >
            退出登录
          </button>
          <Link to="/" className="w-full text-sm text-gray-500 hover:text-gray-300 py-2 block text-center mt-2">
            ← 返回前台
          </Link>
        </div>
      </aside>

      {/* 主内容 */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}
