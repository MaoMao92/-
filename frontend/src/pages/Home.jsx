import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../api'
import GameCard from '../components/GameCard'
import { useConfig } from '../context/ConfigContext'
import useGridColumns from '../hooks/useGridColumns'

export default function Home() {
  const { config, categories } = useConfig()
  const [hotGames, setHotGames] = useState([])
  const [freeGames, setFreeGames] = useState([])
  const [onlineGames, setOnlineGames] = useState([])
  const [latestGames, setLatestGames] = useState([])
  const [faqs, setFaqs] = useState([])
  // 动态列数 → 每个区块数量 = 列数 × 2 行，末行满行无留白
  const [gridRef, cols] = useGridColumns(200, 16)
  const sectionLimit = cols * 2

  useEffect(() => {
    loadData()
  }, [sectionLimit])

  const loadData = async () => {
    try {
      const [hot, free, online, latest, faqRes] = await Promise.all([
        api.get('/games/section/hot', { params: { limit: sectionLimit } }),
        api.get('/games/section/free', { params: { limit: sectionLimit } }),
        api.get('/games/section/online', { params: { limit: sectionLimit } }),
        api.get('/games/section/latest', { params: { limit: sectionLimit } }),
        api.get('/faqs')
      ])
      setHotGames(hot.data)
      setFreeGames(free.data)
      setOnlineGames(online.data)
      setLatestGames(latest.data)
      setFaqs(faqRes.data)
    } catch (e) {
      console.error(e)
    }
  }

  return (
    <div className="container mx-auto px-4 py-6">
      {/* 📢 顶部公告条（后台配置，留空不显示） */}
      {config.announcement_bar && (
        <div className="mb-5 bg-gradient-to-r from-yellow-500/15 to-orange-500/15 border border-yellow-600/30 rounded-xl px-4 py-2.5 flex items-center gap-2 text-sm text-yellow-300">
          <span className="shrink-0">📢</span>
          <span>{config.announcement_bar}</span>
        </div>
      )}

      {/* 🎯 Hero 横幅 */}
      <section className="relative mb-10 overflow-hidden rounded-3xl border border-gray-800/80">
        {/* 背景装饰 */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#1a1a2e] via-[#16162a] to-[#0f0f1a]" />
        <div className="glow-blob bg-primary" style={{ top: '-80px', right: '-60px', width: '300px', height: '300px' }} />
        <div className="glow-blob bg-secondary" style={{ bottom: '-80px', left: '-40px', width: '250px', height: '250px' }} />
        
        <div className="relative px-6 md:px-12 py-12 md:py-16 text-center">
          {/* 标签徽章 */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 mb-6 backdrop-blur-sm">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <span className="text-sm text-gray-300">站点运行中 · 资源每日更新</span>
          </div>
          
          <h1 className="text-4xl md:text-6xl font-black gradient-text mb-4 tracking-tight">
            {config.hero_title || '上千资源 ✦ 每日更新'}
          </h1>
          <p className="text-gray-400 text-base md:text-lg mb-8 max-w-xl mx-auto">
            {config.hero_subtitle || '搜一搜，你想找的 · 登录购买，包后续更新'}
          </p>
          
          <div className="flex flex-wrap justify-center gap-3">
            <Link 
              to="/category" 
              className="btn-primary btn-glow px-6 py-3 font-bold rounded-xl"
            >
              🎮 浏览全部资源
            </Link>
            <Link 
              to="/vip" 
              className="bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-400 hover:to-orange-400 text-white px-6 py-3 rounded-xl font-bold transition shadow-lg shadow-orange-500/20"
            >
              👑 开通会员
            </Link>
          </div>

          {/* 快速分类标签 */}
          {categories.length > 0 && (
            <div className="mt-8 pt-8 border-t border-gray-800/60">
              <div className="flex flex-wrap justify-center gap-2">
                {categories.slice(0, 8).map(cat => (
                  <Link 
                    key={cat.id} 
                    to={`/category/${cat.slug}`}
                    className="px-4 py-1.5 rounded-full bg-gray-800/60 hover:bg-gray-700/60 text-gray-300 hover:text-white text-sm transition border border-gray-700/40 hover:border-gray-600"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 🔥 热门推荐 */}
      {hotGames.length > 0 && (
        <section className="mb-12">
          <div className="flex items-center justify-between mb-5">
            <h2 className="section-title">
              <span className="text-2xl">🔥</span> 热门推荐
              <span className="text-sm text-gray-500 font-normal ml-2">人气最高</span>
            </h2>
            <Link to="/category?type=hot" className="text-sm text-gray-400 hover:text-primary flex items-center gap-1 group">
              查看全部
              <span className="transition group-hover:translate-x-0.5">→</span>
            </Link>
          </div>
          <div ref={gridRef} className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))' }}>
            {hotGames.map(game => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
        </section>
      )}

      {/* 🎮 联机专区 */}
      {onlineGames.length > 0 && (
        <section className="mb-12">
          <div className="flex items-center justify-between mb-5">
            <h2 className="section-title">
              <span className="text-2xl">🎮</span> 联机专区
              <span className="text-sm text-gray-500 font-normal ml-2">在线对战</span>
            </h2>
            <Link to="/category?type=online" className="text-sm text-gray-400 hover:text-primary flex items-center gap-1 group">
              查看全部
              <span className="transition group-hover:translate-x-0.5">→</span>
            </Link>
          </div>
          <div ref={gridRef} className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))' }}>
            {onlineGames.map(game => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
        </section>
      )}

      {/* 🎁 免费专区 */}
      {freeGames.length > 0 && (
        <section className="mb-12">
          <div className="flex items-center justify-between mb-5">
            <h2 className="section-title">
              <span className="text-2xl">🎁</span> 免费专区
              <span className="text-sm text-gray-500 font-normal ml-2">零元带走</span>
            </h2>
            <Link to="/category?type=free" className="text-sm text-gray-400 hover:text-primary flex items-center gap-1 group">
              查看全部
              <span className="transition group-hover:translate-x-0.5">→</span>
            </Link>
          </div>
          <div ref={gridRef} className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))' }}>
            {freeGames.map(game => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
        </section>
      )}

      {/* 💎 会员推广 */}
      {/* 赞助横幅（后台可配置，sponsor_enabled=0 隐藏） */}
      {config.sponsor_enabled !== '0' && (
      <section className="my-12 relative overflow-hidden rounded-3xl border border-yellow-500/20">
        <div className="absolute inset-0 bg-gradient-to-r from-orange-600/20 via-yellow-500/10 to-orange-600/20" />
        <div className="glow-blob bg-yellow-500" style={{ top: '-100px', right: '-50px', width: '300px', height: '300px' }} />

        <div className="relative px-6 md:px-12 py-10 text-center">
          {config.sponsor_badge && (
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-yellow-500/20 text-yellow-300 text-xs font-bold mb-4 border border-yellow-500/30">
              {config.sponsor_badge}
            </div>
          )}
          <h2 className="text-2xl md:text-3xl font-bold text-white mb-3">
            {config.sponsor_title || '🐘 赞助小象，让我们走的更远'}
          </h2>
          <p className="text-white/70 mb-6 max-w-xl mx-auto text-sm md:text-base">
            {config.sponsor_text}
          </p>
          
          {/* 快速展示三档价格 */}
          <div className="flex justify-center gap-4 mb-6 text-sm">
            <div className="bg-black/30 backdrop-blur px-4 py-2 rounded-lg border border-white/10">
              <div className="text-gray-400 text-xs">月卡</div>
              <div className="text-yellow-400 font-bold">{config.monthly_price || '28'} 象币</div>
            </div>
            <div className="bg-black/30 backdrop-blur px-4 py-2 rounded-lg border border-yellow-500/30">
              <div className="text-yellow-300 text-xs">年卡 ⭐</div>
              <div className="text-yellow-400 font-bold">{config.yearly_price || '88'} 象币</div>
            </div>
            <div className="bg-black/30 backdrop-blur px-4 py-2 rounded-lg border border-orange-500/30">
              <div className="text-orange-300 text-xs">终身 👑</div>
              <div className="text-yellow-400 font-bold">{config.lifetime_price || '258'} 象币</div>
            </div>
          </div>
          
          <Link
            to="/vip"
            className="inline-block bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-8 py-3 rounded-xl font-bold hover:opacity-90 transition shadow-lg shadow-orange-500/30 btn-glow"
          >
            立即开通会员 →
          </Link>
        </div>
      </section>
      )}

      {/* 🆕 最新资源 */}
      {latestGames.length > 0 && (
        <section className="mb-12">
          <div className="flex items-center justify-between mb-5">
            <h2 className="section-title">
              <span className="text-2xl">🆕</span> 最新资源
              <span className="text-sm text-gray-500 font-normal ml-2">刚上架</span>
            </h2>
            <Link to="/category" className="text-sm text-gray-400 hover:text-primary flex items-center gap-1 group">
              查看全部
              <span className="transition group-hover:translate-x-0.5">→</span>
            </Link>
          </div>
          <div ref={gridRef} className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))' }}>
            {latestGames.map(game => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
        </section>
      )}

      {/* ❓ 常见问题 */}
      {faqs.length > 0 && (
        <section className="mb-10">
          <h2 className="section-title mb-5">
            <span className="text-2xl">❓</span> 常见问题
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {faqs.map(faq => (
              <div 
                key={faq.id} 
                className="card p-5 hover:border-primary/30"
              >
                <h3 className="font-semibold text-primary mb-2 flex items-start gap-2">
                  <span className="text-secondary shrink-0">Q</span>
                  <span>{faq.question}</span>
                </h3>
                <p className="text-gray-400 text-sm flex items-start gap-2">
                  <span className="text-green-400 shrink-0">A</span>
                  <span>{faq.answer}</span>
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
