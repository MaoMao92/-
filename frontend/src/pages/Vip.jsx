import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import { useConfig } from '../context/ConfigContext'

export default function Vip() {
  const { user, refreshProfile } = useAuth()
  const { config } = useConfig()
  const navigate = useNavigate()
  const [prices, setPrices] = useState({ monthly: 28, yearly: 88, lifetime: 258 })
  const [loading, setLoading] = useState(null)

  useEffect(() => {
    // 后端返回键为 monthly_price / yearly_price / lifetime_price，映射并兜底默认值
    api.get('/orders/prices').then(res => {
      const d = res.data || {}
      setPrices({
        monthly: Number(d.monthly_price) || 28,
        yearly: Number(d.yearly_price) || 88,
        lifetime: Number(d.lifetime_price) || 258,
      })
    }).catch(() => {})
  }, [])

  const plans = [
    {
      type: 'monthly',
      name: '月卡会员',
      tagline: '轻度玩家体验',
      price: prices.monthly,
      originalPrice: null,
      period: '30天',
      features: [
        '非限定游戏免费下载',
        '限定资源 5 折优惠',
        '7x24 小时站内客服',
        '资源更新持续享受',
      ],
      color: 'from-blue-500 to-indigo-600',
      glow: 'shadow-blue-500/20',
      borderColor: 'border-blue-500/30',
      icon: '🌟'
    },
    {
      type: 'yearly',
      name: '年卡会员',
      tagline: '爱好者首选 · 节省 68%',
      price: prices.yearly,
      originalPrice: prices.monthly * 12,
      period: '365天',
      features: [
        '非限定游戏免费下载',
        '限定资源 5 折优惠',
        '7x24 小时站内客服',
        '资源更新持续享受',
        '专属客服绿色通道',
      ],
      color: 'from-purple-500 to-violet-600',
      glow: 'shadow-purple-500/30',
      borderColor: 'border-purple-500/50',
      icon: '⭐',
      popular: true
    },
    {
      type: 'lifetime',
      name: '终身会员',
      tagline: '发烧友必备 · 一次买断',
      price: prices.lifetime,
      originalPrice: null,
      period: '永久',
      features: [
        '全部游戏免费下载（含限定）',
        '限定资源永久免费',
        '全部特权终身享有',
        '专属 VIP 客服',
        '远程协助安装指导',
      ],
      color: 'from-yellow-500 to-orange-600',
      glow: 'shadow-orange-500/30',
      borderColor: 'border-yellow-500/50',
      icon: '👑'
    }
  ]

  const handlePurchase = async (type) => {
    if (!user) {
      navigate('/login')
      return
    }
    setLoading(type)
    try {
      await api.post('/orders/purchase', { membership_type: type })
      alert('🎉 购买成功！会员已开通')
      refreshProfile()
    } catch (e) {
      const msg = e.response?.data?.message || e.message || '购买失败'
      alert('❌ ' + msg)
    } finally {
      setLoading(null)
    }
  }

  // 会员权益对比
  const comparison = [
    { feature: '非限定游戏免费下载', monthly: true, yearly: true, lifetime: true },
    { feature: '限定资源免费下载', monthly: false, yearly: false, lifetime: true },
    { feature: '限定资源折扣', monthly: '5折', yearly: '5折', lifetime: '免费' },
    { feature: '会员有效期', monthly: '30天', yearly: '365天', lifetime: '永久' },
    { feature: '专属VIP客服', monthly: false, yearly: false, lifetime: true },
  ]

  return (
    <div className="container mx-auto px-4 py-8">
      {/* 顶部 Hero */}
      <div className="text-center mb-12 relative">
        <div className="glow-blob bg-yellow-500" style={{ top: '-60px', left: '50%', transform: 'translateX(-50%)', width: '300px', height: '300px' }} />
        <div className="relative">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-yellow-500/10 border border-yellow-500/30 mb-4">
            <span className="text-sm text-yellow-300">{config.sponsor_title || '🐘 赞助小象，让我们走的更远'}</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-black gradient-text mb-4">
            开通会员，畅享全部资源
          </h1>
          <p className="text-gray-400 max-w-xl mx-auto">
            {config.sponsor_text}
          </p>
        </div>
      </div>

      {/* 会员方案三选一 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto mb-12">
        {plans.map(plan => {
          const isCurrentPlan = user?.membership?.type === plan.type && user.membership?.isActive
          return (
            <div
              key={plan.type}
              className={`vip-card relative bg-gradient-to-b from-dark to-[#141428] rounded-2xl border-2 ${
                plan.popular ? plan.borderColor : 'border-gray-800'
              } p-6 transition-all hover:scale-[1.02] hover:shadow-2xl ${plan.glow}`}
            >
              {/* 热门标签 */}
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <div className="bg-gradient-to-r from-yellow-500 to-orange-500 text-black text-xs font-bold px-4 py-1.5 rounded-full shadow-lg">
                    🔥 最受欢迎
                  </div>
                </div>
              )}
              
              {/* 当前持有标签 */}
              {isCurrentPlan && (
                <div className="absolute top-4 right-4 bg-green-500/20 text-green-400 text-xs font-bold px-2.5 py-1 rounded-full border border-green-500/30">
                  ✓ 当前方案
                </div>
              )}

              {/* 图标 + 标题 */}
              <div className="text-center mb-5">
                <div className={`inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br ${plan.color} mb-4 shadow-lg ${plan.glow}`}>
                  <span className="text-3xl">{plan.icon}</span>
                </div>
                <div className="text-xs text-gray-500 mb-1">{plan.tagline}</div>
                <h3 className="text-xl font-bold text-white">{plan.name}</h3>
              </div>

              {/* 价格 */}
              <div className="text-center mb-6 pb-5 border-b border-gray-800">
                <div className="flex items-baseline justify-center gap-1">
                  <span className="text-sm text-gray-400">¥</span>
                  <span className={`text-5xl font-black bg-gradient-to-r ${plan.color} bg-clip-text text-transparent`}>
                    {plan.price}
                  </span>
                  <span className="text-gray-400 text-sm">象币</span>
                </div>
                <div className="text-xs text-gray-500 mt-1">有效期 {plan.period}</div>
                {plan.originalPrice && (
                  <div className="text-xs text-gray-600 mt-0.5 line-through">原价 {plan.originalPrice} 象币</div>
                )}
              </div>

              {/* 权益列表 */}
              <ul className="space-y-2.5 mb-6">
                {plan.features.map((f, i) => (
                  <li key={i} className="text-sm text-gray-300 flex items-start gap-2.5">
                    <span className={`shrink-0 w-5 h-5 rounded-full bg-gradient-to-br ${plan.color} flex items-center justify-center text-white text-xs font-bold`}>
                      ✓
                    </span>
                    <span className="leading-snug">{f}</span>
                  </li>
                ))}
              </ul>

              {/* 购买按钮 */}
              <button
                onClick={() => handlePurchase(plan.type)}
                disabled={loading === plan.type || isCurrentPlan}
                className={`w-full py-3.5 rounded-xl font-bold transition-all text-white bg-gradient-to-r ${plan.color} shadow-lg ${plan.glow} btn-glow disabled:opacity-40 disabled:cursor-not-allowed ${
                  isCurrentPlan ? 'cursor-not-allowed' : 'hover:shadow-xl hover:scale-[1.02]'
                }`}
              >
                {isCurrentPlan 
                  ? '✓ 当前持有' 
                  : loading === plan.type 
                    ? '处理中...' 
                    : user 
                      ? (plan.price > user.coins ? `象币不足(${user.coins})` : '立即购买')
                      : '登录购买'}
              </button>
            </div>
          )
        })}
      </div>

      {/* 权益对比表 */}
      <div className="max-w-4xl mx-auto mb-12 bg-dark/50 rounded-2xl border border-gray-800 overflow-hidden">
        <div className="p-5 border-b border-gray-800">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <span>📋</span> 权益对比
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-black/30">
                <th className="text-left p-4 font-medium text-gray-400">权益</th>
                <th className="text-center p-4 font-medium">
                  <span className="text-blue-400">🌟 月卡</span>
                </th>
                <th className="text-center p-4 font-medium border-l border-gray-800">
                  <span className="text-purple-400">⭐ 年卡</span>
                </th>
                <th className="text-center p-4 font-medium border-l border-gray-800">
                  <span className="text-yellow-400">👑 终身</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {comparison.map((row, idx) => (
                <tr key={idx} className="border-t border-gray-800/60 hover:bg-black/20">
                  <td className="p-4 text-gray-300">{row.feature}</td>
                  <td className="text-center p-4">
                    {row.monthly === true ? <span className="text-green-400">✓</span> : 
                     row.monthly === false ? <span className="text-gray-600">—</span> :
                     <span className="text-gray-300">{row.monthly}</span>}
                  </td>
                  <td className="text-center p-4 border-l border-gray-800">
                    {row.yearly === true ? <span className="text-green-400">✓</span> : 
                     row.yearly === false ? <span className="text-gray-600">—</span> :
                     <span className="text-gray-300">{row.yearly}</span>}
                  </td>
                  <td className="text-center p-4 border-l border-gray-800">
                    {row.lifetime === true ? <span className="text-green-400 font-bold">✓</span> : 
                     row.lifetime === false ? <span className="text-gray-600">—</span> :
                     <span className="text-yellow-400 font-medium">{row.lifetime}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 会员说明 */}
      <div className="max-w-3xl mx-auto bg-dark/50 rounded-xl border border-gray-800 p-6">
        <h2 className="font-bold mb-4 flex items-center gap-2">
          <span>📖</span> 会员说明
        </h2>
        <ul className="space-y-2 text-sm text-gray-400 leading-relaxed">
          <li>• <span className="text-gray-300">月卡会员</span>：有效期 30 天，可免费下载非限定游戏，限定资源 5 折</li>
          <li>• <span className="text-gray-300">年卡会员</span>：有效期 365 天，权益同月卡，时长更划算</li>
          <li>• <span className="text-gray-300">终身会员</span>：永久有效，全部游戏免费下载（含限定资源）</li>
          <li>• <span className="text-gray-300">象币</span>：会员使用象币购买，象币可通过后台管理充值</li>
          <li>• <span className="text-gray-300">叠加规则</span>：会员时长在现有到期时间上叠加，不会丢失剩余时间</li>
        </ul>
      </div>
    </div>
  )
}
