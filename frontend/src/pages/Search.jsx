import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import api from '../api'
import GameCard from '../components/GameCard'
import useGridColumns from '../hooks/useGridColumns'

export default function Search() {
  const [searchParams] = useSearchParams()
  const keyword = searchParams.get('q') || ''
  const [games, setGames] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  // 动态列数 → 每页数量 = 列数 × 5 行，末行满行无留白
  const [gridRef, cols] = useGridColumns(200, 16)
  const pageSize = cols * 5

  useEffect(() => {
    setPage(1)
  }, [keyword, pageSize])

  useEffect(() => {
    if (keyword) loadGames()
  }, [page, pageSize, keyword])

  const loadGames = async () => {
    setLoading(true)
    try {
      const res = await api.get('/games', { params: { page, pageSize, keyword } })
      setGames(res.data.list)
      setTotal(res.data.total)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const totalPages = Math.ceil(total / pageSize)

  return (
    <div className="container mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold mb-2">搜索结果</h1>
      <p className="text-gray-400 mb-6">关键词："{keyword}"，共找到 {total} 个结果</p>

      {loading ? (
        <div className="text-center py-20 text-gray-400">搜索中...</div>
      ) : games.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <p className="text-4xl mb-4">🔍</p>
          <p>没有找到相关游戏</p>
        </div>
      ) : (
        <>
          <div ref={gridRef} className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))' }}>
            {games.map(game => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-8">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1 bg-gray-800 rounded disabled:opacity-50 hover:bg-gray-700">上一页</button>
              <span className="text-gray-400 text-sm">{page} / {totalPages}</span>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-3 py-1 bg-gray-800 rounded disabled:opacity-50 hover:bg-gray-700">下一页</button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
