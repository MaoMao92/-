import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../api'
import { useAuth } from '../context/AuthContext'

export default function GameDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [game, setGame] = useState(null)
  const [loading, setLoading] = useState(true)
  const [currentImage, setCurrentImage] = useState(0)

  useEffect(() => {
    loadGame()
  }, [id])

  const loadGame = async () => {
    setLoading(true)
    try {
      const res = await api.get(`/games/${id}`)
      setGame(res.data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <div className="inline-block animate-spin text-4xl mb-4">⏳</div>
        <p className="text-gray-400">加载中...</p>
      </div>
    )
  }

  if (!game) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <div className="text-6xl mb-4">🔍</div>
        <p className="text-gray-400 text-lg">游戏不存在或已下架</p>
        <button onClick={() => navigate('/')} className="btn-primary mt-4">返回首页</button>
      </div>
    )
  }

  const images = [game.cover_image, ...(game.images || [])].filter(Boolean)
  const perm = game.download_permission || 'need_login'
  const urls = game.download_urls || []

  // 渲染下载区域
  const renderDownloadArea = () => {
    if (perm === 'granted' && urls.length > 0) {
      return (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm text-green-400 mb-1">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            下载链接已解锁
          </div>
          {urls.map((url, idx) => {
            const label = typeof url === 'string' ? `下载链接 ${idx + 1}` : url.name || `下载链接 ${idx + 1}`
            const linkUrl = typeof url === 'string' ? url : url.url
            const shortName = label.length > 10 ? label.slice(0, 10) + '...' : label
            return (
              <a
                key={idx}
                href={linkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between w-full bg-gradient-to-r from-green-600/90 to-emerald-600/90 hover:from-green-500 hover:to-emerald-500 text-white px-4 py-3 rounded-xl transition-all font-medium shadow-lg shadow-green-900/30 hover:shadow-green-900/50 group"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl">⬇️</span>
                  <span>{shortName}</span>
                </div>
                <span className="text-xs opacity-70 group-hover:opacity-100">点击下载 →</span>
              </a>
            )
          })}
        </div>
      )
    }

    if (perm === 'need_login') {
      return (
        <div className="text-center">
          <div className="bg-gradient-to-br from-yellow-900/40 to-yellow-800/20 border border-yellow-600/40 rounded-2xl p-5 mb-4">
            <div className="text-4xl mb-3">🔒</div>
            <div className="text-yellow-300 font-semibold mb-1">需要登录</div>
            <div className="text-xs text-gray-400">登录后查看下载权限</div>
          </div>
          <button onClick={() => navigate('/login')} className="w-full btn-secondary btn-glow py-3.5 font-bold rounded-xl">
            立即登录 →
          </button>
        </div>
      )
    }

    if (perm === 'need_member') {
      return (
        <div className="text-center">
          <div className="bg-gradient-to-br from-orange-900/40 to-orange-800/20 border border-orange-500/40 rounded-2xl p-5 mb-4">
            <div className="text-4xl mb-3">⭐</div>
            <div className="text-orange-300 font-semibold mb-1">会员专享</div>
            <div className="text-xs text-gray-400">开通会员即可免费下载全部非限定资源</div>
          </div>
          <button onClick={() => navigate('/vip')} className="w-full bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-400 hover:to-yellow-400 text-white py-3.5 rounded-xl font-bold transition shadow-lg shadow-orange-500/30 btn-glow">
            开通会员 →
          </button>
        </div>
      )
    }

    if (perm === 'need_pay_for_limited') {
      return (
        <div className="text-center">
          <div className="bg-gradient-to-br from-purple-900/40 to-pink-900/20 border border-purple-500/40 rounded-2xl p-5 mb-4">
            <div className="text-4xl mb-3">💎</div>
            <div className="text-purple-300 font-semibold mb-1">限定资源</div>
            <div className="text-xs text-gray-400">升级终身会员，独享全部限定资源免费下载</div>
          </div>
          <button onClick={() => navigate('/vip')} className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-400 hover:to-pink-400 text-white py-3.5 rounded-xl font-bold transition shadow-lg shadow-purple-500/30 btn-glow">
            升级终身会员 →
          </button>
        </div>
      )
    }

    return null
  }

  return (
    <div className="container mx-auto px-4 py-6">
      {/* 面包屑 */}
      <div className="text-sm text-gray-500 mb-5 flex items-center gap-1.5">
        <a href="/" className="hover:text-gray-300">🏠 首页</a>
        <span>/</span>
        <a href="/category" className="hover:text-gray-300">游戏</a>
        <span>/</span>
        <span className="text-gray-200 truncate">{game.title}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 左侧 - 图片和介绍 */}
        <div className="lg:col-span-2 space-y-5">
          {/* 主图展示 */}
          <div className="card overflow-hidden">
            {images.length > 0 ? (
              <div className="relative">
                <img 
                  src={images[currentImage]} 
                  alt={game.title} 
                  className="w-full max-h-[500px] object-contain bg-black/50" 
                />
                {/* 图片计数 */}
                {images.length > 1 && (
                  <div className="absolute bottom-3 right-3 bg-black/70 backdrop-blur px-2.5 py-1 rounded text-xs text-gray-300">
                    {currentImage + 1} / {images.length}
                  </div>
                )}
              </div>
            ) : (
              <div className="w-full h-80 bg-gray-800 flex items-center justify-center text-gray-500">
                <div className="text-center">
                  <div className="text-5xl mb-2">🖼️</div>
                  <div>暂无图片</div>
                </div>
              </div>
            )}
          </div>

          {/* 缩略图导航 */}
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-2">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentImage(idx)}
                  className={`shrink-0 w-20 h-20 rounded-lg overflow-hidden transition-all ${
                    currentImage === idx 
                      ? 'ring-2 ring-primary scale-105 shadow-lg shadow-primary/30' 
                      : 'ring-1 ring-gray-700 hover:ring-gray-500 opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* 游戏简介 */}
          <div className="card p-6">
            <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
              <span className="w-1 h-5 bg-gradient-to-b from-primary to-secondary rounded-full" />
              游戏简介
            </h2>
            <p className="text-gray-300 leading-relaxed whitespace-pre-wrap">
              {game.description || '暂无简介'}
            </p>
          </div>

          {/* 详细内容 */}
          {game.content && (
            <div className="card p-6">
              <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
                <span className="w-1 h-5 bg-gradient-to-b from-primary to-secondary rounded-full" />
                游戏详情
              </h2>
              <div className="text-gray-300 leading-relaxed whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: game.content }} />
            </div>
          )}
        </div>

        {/* 右侧 - 信息 + 下载（sticky） */}
        <div className="lg:col-span-1">
          <div className="card p-6 sticky top-24">
            {/* 标题 */}
            <h1 className="text-xl font-bold mb-3 bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
              {game.title}
            </h1>

            {/* 标签（!! 转布尔，避免 SQLite 返回 0 被 React 渲染成文本） */}
            <div className="flex flex-wrap gap-1.5 mb-4">
              {!!game.is_hot && <span className="tag bg-gradient-to-r from-red-600 to-pink-600 text-white">🔥 热门</span>}
              {!!game.is_free && <span className="tag bg-gradient-to-r from-green-500 to-emerald-600 text-white">🎁 免费</span>}
              {!!game.is_online && <span className="tag bg-gradient-to-r from-blue-500 to-cyan-600 text-white">🎮 联机</span>}
              {!!game.is_limited && <span className="tag bg-gradient-to-r from-purple-500 to-pink-500 text-white">💎 限定</span>}
            </div>

            {/* 信息列表 */}
            <div className="bg-black/20 rounded-xl p-4 mb-5 space-y-2.5 text-sm">
              {game.version && (
                <div className="flex justify-between">
                  <span className="text-gray-500">版本</span>
                  <span className="text-gray-200 font-medium">v{game.version}</span>
                </div>
              )}
              {game.size && (
                <div className="flex justify-between">
                  <span className="text-gray-500">大小</span>
                  <span className="text-gray-200 font-medium">{game.size}</span>
                </div>
              )}
              {game.language && (
                <div className="flex justify-between">
                  <span className="text-gray-500">语言</span>
                  <span className="text-gray-200 font-medium">{game.language}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-500">👁 浏览</span>
                <span className="text-gray-300">{game.view_count}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">⬇ 下载</span>
                <span className="text-gray-300">{game.download_count}</span>
              </div>
              {game.category_names?.length > 0 && (
                <div className="flex justify-between">
                  <span className="text-gray-500">分类</span>
                  <span className="text-gray-300">{game.category_names.join('、')}</span>
                </div>
              )}
            </div>

            {/* 分割线 */}
            <div className="border-t border-gray-700/60 pt-4">
              {renderDownloadArea()}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
