import { useState, useEffect } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import api from '../api'
import GameCard from '../components/GameCard'
import { useConfig } from '../context/ConfigContext'
import useGridColumns from '../hooks/useGridColumns'

export default function Category() {
  const { slug } = useParams()
  const [searchParams] = useSearchParams()
  const { categories } = useConfig()
  const [games, setGames] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState('')
  const [loading, setLoading] = useState(false)
  // 动态列数 → 每页数量 = 列数 × 5 行，末行永远满行无留白
  const [gridRef, cols] = useGridColumns(200, 16)
  const pageSize = cols * 5

  const type = searchParams.get('type')
  const currentCategory = categories.find(c => c.slug === slug)

  useEffect(() => {
    setPage(1)
  }, [slug, type, sort, pageSize])

  useEffect(() => {
    loadGames()
    // currentCategory 依赖 ConfigContext 异步加载的分类数据，必须放入依赖，否则整页刷新后筛选不生效
  }, [page, pageSize, slug, type, sort, currentCategory?.id])

  const loadGames = async () => {
    setLoading(true)
    try {
      const params = { page, pageSize }
      if (currentCategory) params.category = currentCategory.id
      if (type) params.type = type
      if (sort) params.sort = sort
      const res = await api.get('/games', { params })
      setGames(res.data.list)
      setTotal(res.data.total)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const totalPages = Math.ceil(total / pageSize)

  const getTitle = () => {
    if (type === 'hot') return '🔥 热门推荐'
    if (type === 'free') return '🎁 免费专区'
    if (type === 'online') return '🎮 联机专区'
    if (currentCategory) return currentCategory.name
    return '全部分类'
  }

  return (
    <div className="container mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold mb-6">{getTitle()}</h1>

      {/* 分类筛选 */}
      <div className="bg-dark rounded-lg p-4 mb-6">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => window.location.href = '/category'}
            className={`px-3 py-1 rounded text-sm ${!slug ? 'bg-primary text-white' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'}`}
          >
            全部
          </button>
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => window.location.href = `/category/${cat.slug}`}
              className={`px-3 py-1 rounded text-sm ${slug === cat.slug ? 'bg-primary text-white' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'}`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* 排序 */}
        <div className="flex items-center gap-4 mt-4 pt-4 border-t border-gray-800">
          <span className="text-sm text-gray-400">排序：</span>
          <button
            onClick={() => setSort('')}
            className={`text-sm ${!sort ? 'text-primary' : 'text-gray-400 hover:text-white'}`}
          >
            最新
          </button>
          <button
            onClick={() => setSort('views')}
            className={`text-sm ${sort === 'views' ? 'text-primary' : 'text-gray-400 hover:text-white'}`}
          >
            浏览最多
          </button>
          <button
            onClick={() => setSort('downloads')}
            className={`text-sm ${sort === 'downloads' ? 'text-primary' : 'text-gray-400 hover:text-white'}`}
          >
            下载最多
          </button>
        </div>
      </div>

      {/* 游戏列表 */}
      {loading ? (
        <div className="text-center py-20 text-gray-400">加载中...</div>
      ) : games.length === 0 ? (
        <div className="text-center py-20 text-gray-400">暂无游戏资源</div>
      ) : (
        <>
          <div ref={gridRef} className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))' }}>
            {games.map(game => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>

          {/* 分页 */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-8">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1 bg-gray-800 rounded disabled:opacity-50 hover:bg-gray-700"
              >
                上一页
              </button>
              <span className="text-gray-400 text-sm">{page} / {totalPages}</span>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1 bg-gray-800 rounded disabled:opacity-50 hover:bg-gray-700"
              >
                下一页
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
