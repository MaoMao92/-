import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useConfig } from '../context/ConfigContext'

export default function Header() {
  const { user, logout } = useAuth()
  const { config, categories } = useConfig()
  const [keyword, setKeyword] = useState('')
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [showMobileMenu, setShowMobileMenu] = useState(false)
  const navigate = useNavigate()

  const handleSearch = (e) => {
    e.preventDefault()
    if (keyword.trim()) {
      navigate(`/search?q=${encodeURIComponent(keyword.trim())}`)
    }
  }

  return (
    <header className="bg-dark sticky top-0 z-50 shadow-lg border-b border-gray-800">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            {config.site_logo
              ? <img src={config.site_logo} alt={config.site_name || 'logo'} className="h-9 max-w-[160px] object-contain" />
              : <span className="text-2xl">🐘</span>}
            <span className="text-xl font-bold gradient-text">{config.site_name || '小象单机游戏'}</span>
          </Link>

          {/* 搜索框 - 桌面端 */}
          <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md mx-8">
            <div className="relative w-full">
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="搜一搜，你想找的..."
                className="w-full bg-gray-800 text-white px-4 py-2 pr-10 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white">
                🔍
              </button>
            </div>
          </form>

          {/* 右侧菜单 */}
          <div className="flex items-center gap-4">
            <Link to="/vip" className="hidden md:block text-secondary hover:text-orange-400 font-medium">
              👑 开通会员
            </Link>

            {user ? (
              <div className="relative">
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center gap-2 text-sm hover:text-primary"
                >
                  <span className="text-lg">👤</span>
                  <span className="hidden sm:inline">{user.username}</span>
                  {user.membership?.isActive && (
                    <span className="tag bg-yellow-600 text-yellow-100">
                      {user.membership.typeName}
                    </span>
                  )}
                </button>
                {showUserMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-dark border border-gray-700 rounded-lg shadow-xl py-2">
                    <Link to="/user" className="block px-4 py-2 hover:bg-gray-800" onClick={() => setShowUserMenu(false)}>
                      个人中心
                    </Link>
                    <Link to="/user" className="block px-4 py-2 hover:bg-gray-800" onClick={() => setShowUserMenu(false)}>
                      象币余额: {user.coins}
                    </Link>
                    <button
                      onClick={() => { logout(); setShowUserMenu(false); navigate('/') }}
                      className="block w-full text-left px-4 py-2 hover:bg-gray-800 text-red-400"
                    >
                      退出登录
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login" className="text-sm hover:text-primary">登录</Link>
                <Link to="/register" className="text-sm bg-primary px-3 py-1 rounded hover:bg-blue-600">注册</Link>
              </div>
            )}

            <button
              className="md:hidden text-2xl"
              onClick={() => setShowMobileMenu(!showMobileMenu)}
            >
              ☰
            </button>
          </div>
        </div>

        {/* 移动端搜索 */}
        <form onSubmit={handleSearch} className="md:hidden pb-3">
          <div className="relative">
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜一搜，你想找的..."
              className="w-full bg-gray-800 text-white px-4 py-2 rounded-lg focus:outline-none"
            />
          </div>
        </form>

        {/* 分类导航 */}
        <nav className="hidden md:flex items-center gap-1 py-2 overflow-x-auto">
          <Link to="/" className="px-3 py-1 text-sm text-gray-300 hover:text-white whitespace-nowrap">首页</Link>
          <Link to="/category" className="px-3 py-1 text-sm text-gray-300 hover:text-white whitespace-nowrap">全部分类</Link>
          {categories.map(cat => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className="px-3 py-1 text-sm text-gray-300 hover:text-white whitespace-nowrap"
            >
              {cat.name}
            </Link>
          ))}
          <Link to="/vip" className="px-3 py-1 text-sm text-gray-300 hover:text-white whitespace-nowrap">会员中心</Link>
          <Link to="/faq" className="px-3 py-1 text-sm text-gray-300 hover:text-white whitespace-nowrap">常见问题</Link>
        </nav>

        {/* 移动端菜单 */}
        {showMobileMenu && (
          <nav className="md:hidden py-3 border-t border-gray-800">
            <div className="grid grid-cols-3 gap-2">
              <Link to="/" className="px-3 py-2 text-sm text-gray-300 hover:text-white" onClick={() => setShowMobileMenu(false)}>首页</Link>
              <Link to="/category" className="px-3 py-2 text-sm text-gray-300 hover:text-white" onClick={() => setShowMobileMenu(false)}>全部分类</Link>
              <Link to="/vip" className="px-3 py-2 text-sm text-gray-300 hover:text-white" onClick={() => setShowMobileMenu(false)}>会员中心</Link>
              {categories.map(cat => (
                <Link
                  key={cat.id}
                  to={`/category/${cat.slug}`}
                  className="px-3 py-2 text-sm text-gray-300 hover:text-white"
                  onClick={() => setShowMobileMenu(false)}
                >
                  {cat.name}
                </Link>
              ))}
              <Link to="/faq" className="px-3 py-2 text-sm text-gray-300 hover:text-white" onClick={() => setShowMobileMenu(false)}>常见问题</Link>
            </div>
          </nav>
        )}
      </div>
    </header>
  )
}
