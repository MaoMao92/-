import { Link } from 'react-router-dom'

/** 本地 SVG 封面：渐变底色（按标题哈希取色）+ 中文标题文字 + 图标，支持中文渲染 */
function svgCover(title) {
  const palettes = [
    ['#4e6ef2', '#7c3aed'], ['#c0392b', '#e74c3c'], ['#0e7490', '#06b6d4'],
    ['#b45309', '#f59e0b'], ['#166534', '#22c55e'], ['#9d174d', '#ec4899'],
  ]
  let h = 0
  for (const ch of String(title || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  const [c1, c2] = palettes[h % palettes.length]
  const text = String(title || '游戏资源')
  const line1 = text.slice(0, 8)
  const line2 = text.length > 8 ? text.slice(8, 16) : ''
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400" viewBox="0 0 300 400">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="#0f0f1a"/></linearGradient></defs>
<rect fill="url(#g)" width="300" height="400"/>
<text x="150" y="170" font-size="56" text-anchor="middle">🎮</text>
<text fill="#ffffff" font-size="19" font-weight="bold" text-anchor="middle" x="150" y="230" font-family="Microsoft YaHei,sans-serif">${esc(line1)}</text>
${line2 ? `<text fill="#e5e7eb" font-size="16" text-anchor="middle" x="150" y="258" font-family="Microsoft YaHei,sans-serif">${esc(line2)}</text>` : ''}
</svg>`
  return 'data:image/svg+xml,' + encodeURIComponent(svg)
}

/** 判断外链封面是否可靠（placehold.co 不支持中文，直接换本地 SVG） */
function isUnreliable(url) {
  return !url || url.includes('placehold.co')
}

/** Steam header.jpg 是 460x215 横图，竖版卡片裁切严重 → 换成原生 600x900 竖版库图 */
function transformCover(url) {
  if (url && url.includes('steamstatic.com/steam/apps/') && url.endsWith('header.jpg')) {
    return url.replace(/header\.jpg$/, 'library_600x900.jpg')
  }
  return url
}

export default function GameCard({ game }) {
  const fallback = svgCover(game.title)
  const rawUrl = game.cover_image || ''
  const src = isUnreliable(rawUrl) ? fallback : transformCover(rawUrl)

  return (
    <Link to={`/game/${game.slug || game.id}`} className="game-card group block">
      <div className="relative overflow-hidden rounded-xl bg-gray-800 aspect-[3/4] border border-gray-800/60 shadow-lg shadow-black/20">
        <img
          src={src}
          alt={game.title}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
          loading="lazy"
          onError={e => {
            // 竖版库图不存在（老游戏）→ 回退横版 header；再失败 → 本地 SVG
            if (e.target.src.includes('library_600x900')) {
              e.target.src = rawUrl
            } else if (e.target.src !== fallback) {
              e.target.src = fallback
            }
          }}
        />
        
        {/* 顶部渐变遮罩 + 标签 */}
        <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/70 to-transparent pointer-events-none" />
        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
          {!!game.is_hot && <span className="tag bg-gradient-to-r from-red-600 to-pink-600 text-white shadow-md">🔥 热门</span>}
          {!!game.is_free && <span className="tag bg-gradient-to-r from-green-500 to-emerald-600 text-white shadow-md">🎁 免费</span>}
          {!!game.is_online && <span className="tag bg-gradient-to-r from-blue-500 to-cyan-600 text-white shadow-md">🎮 联机</span>}
          {!!game.is_limited && <span className="tag bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-md">💎 限定</span>}
        </div>
        
        {/* 价格/免费标签 */}
        {game.is_free ? (
          <div className="absolute bottom-2 left-2 bg-gradient-to-r from-green-600 to-emerald-500 px-2.5 py-1 rounded-lg text-white text-xs font-bold shadow-lg">
            ✨ 免费下载
          </div>
        ) : game.is_limited ? (
          <div className="absolute bottom-2 right-2 bg-gradient-to-r from-purple-600 to-pink-500 px-2.5 py-1 rounded-lg text-white text-xs font-bold shadow-lg">
            💎 {game.price > 0 ? `${game.price}象币` : '终身专享'}
          </div>
        ) : (
          <div className="absolute bottom-2 right-2 bg-black/70 backdrop-blur-sm px-2.5 py-1 rounded-lg text-xs font-bold border border-white/10">
            {game.price > 0 ? (
              <span className="text-yellow-400">💰 {game.price} 象币</span>
            ) : (
              <span className="text-secondary">⭐ 会员免费</span>
            )}
          </div>
        )}
      </div>
      
      {/* 标题 + 统计 */}
      <div className="mt-3 px-0.5">
        <h3 className="text-sm font-semibold text-gray-200 group-hover:text-primary line-clamp-2 leading-snug transition-colors">
          {game.title}
        </h3>
        <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-500">
          <span className="flex items-center gap-0.5">
            👁 {formatNumber(game.view_count)}
          </span>
          <span className="flex items-center gap-0.5">
            ⬇ {formatNumber(game.download_count)}
          </span>
          {game.version && (
            <span className="text-gray-600 truncate ml-auto max-w-[60px]">v{game.version}</span>
          )}
        </div>
      </div>
    </Link>
  )
}

function formatNumber(num) {
  if (!num) return 0
  if (num >= 10000) {
    return (num / 10000).toFixed(1) + 'W'
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K'
  }
  return num
}
