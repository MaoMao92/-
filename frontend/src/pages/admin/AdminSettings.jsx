import { useEffect, useState } from 'react'
import api from '../../api'

export default function AdminSettings() {
  const [tab, setTab] = useState('site')
  const [toast, setToast] = useState('')

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 2500)
  }

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">系统设置</h1>
        <p className="text-sm text-gray-500 mt-1">支付对接与数据库管理</p>
      </div>

      {/* Tab 切换 */}
      <div className="flex gap-2 mb-6 border-b border-gray-800">
        {[
          { key: 'site', label: '🏠 站点信息' },
          { key: 'shop', label: '💰 价格与充值' },
          { key: 'payment', label: '💳 支付配置' },
          { key: 'database', label: '🗄️ 数据库管理' },
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-5 py-2.5 text-sm font-medium rounded-t-lg transition ${
              tab === t.key
                ? 'bg-dark text-primary border-b-2 border-primary'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'site' && <SiteTab showToast={showToast} />}
      {tab === 'shop' && <ShopTab showToast={showToast} />}
      {tab === 'payment' && <PaymentTab showToast={showToast} />}
      {tab === 'database' && <DatabaseTab showToast={showToast} />}

      {toast && (
        <div className="fixed bottom-6 right-6 bg-green-600 text-white px-5 py-3 rounded-lg shadow-lg">
          {toast}
        </div>
      )}
    </div>
  )
}

// ============ 支付配置 Tab ============
function PaymentTab({ showToast }) {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    pay_enabled: false,
    easypay_mch_id: '',
    easypay_key: '',
    easypay_url: '',
    easypay_notify_url: '',
    easypay_return_url: '',
  })

  useEffect(() => {
    api.get('/config/payment').then(r => {
      const d = r.data
      setForm({
        pay_enabled: d.pay_enabled,
        easypay_mch_id: d.easypay_mch_id || '',
        easypay_key: d.easypay_key || '',
        easypay_url: d.easypay_url || '',
        easypay_notify_url: d.easypay_notify_url || '',
        easypay_return_url: d.easypay_return_url || '',
      })
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  const save = async () => {
    setSaving(true)
    try {
      await api.put('/config/payment', {
        pay_enabled: form.pay_enabled ? '1' : '0',
        easypay_mch_id: form.easypay_mch_id,
        easypay_key: form.easypay_key,
        easypay_url: form.easypay_url,
        easypay_notify_url: form.easypay_notify_url,
        easypay_return_url: form.easypay_return_url,
      })
      showToast('✅ 支付配置已保存')
    } catch (err) {
      alert(err.response?.data?.message || '保存失败')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="text-gray-500">加载中...</div>

  const inputCls = "w-full bg-darker border border-gray-700 rounded-lg px-3 py-2.5 text-white text-sm focus:border-primary focus:outline-none"

  return (
    <div className="max-w-2xl space-y-5">
      {/* 开关 */}
      <div className="bg-dark rounded-xl border border-gray-800 p-5 flex items-center justify-between">
        <div>
          <div className="text-white font-medium">启用真实易支付</div>
          <div className="text-xs text-gray-500 mt-1">
            关闭时使用内置模拟支付（开发测试用）；开启后订单将跳转到易支付网关
          </div>
        </div>
        <button
          onClick={() => setForm({ ...form, pay_enabled: !form.pay_enabled })}
          className={`w-14 h-7 rounded-full transition relative ${form.pay_enabled ? 'bg-green-600' : 'bg-gray-700'}`}
        >
          <span className={`absolute top-1 w-5 h-5 bg-white rounded-full transition-all ${form.pay_enabled ? 'left-8' : 'left-1'}`} />
        </button>
      </div>

      {/* 表单 */}
      <div className="bg-dark rounded-xl border border-gray-800 p-6 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">商户号 PID *</label>
            <input className={inputCls} value={form.easypay_mch_id}
              onChange={e => setForm({ ...form, easypay_mch_id: e.target.value })}
              placeholder="易支付商户号" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">通信密钥 KEY *</label>
            <input className={inputCls} type="password" value={form.easypay_key}
              onChange={e => setForm({ ...form, easypay_key: e.target.value })}
              placeholder="易支付密钥（脱敏显示，留空不修改）" />
          </div>
        </div>
        <div>
          <label className="block text-sm text-gray-400 mb-1.5">网关地址</label>
          <input className={inputCls} value={form.easypay_url}
            onChange={e => setForm({ ...form, easypay_url: e.target.value })}
            placeholder="https://api.v937.com/submit.php" />
        </div>
        <div>
          <label className="block text-sm text-gray-400 mb-1.5">异步回调地址 notify_url</label>
          <input className={inputCls} value={form.easypay_notify_url}
            onChange={e => setForm({ ...form, easypay_notify_url: e.target.value })}
            placeholder="https://yourgame.com/api/orders/callback" />
          <p className="text-xs text-gray-600 mt-1">需公网可访问；填到易支付商户后台的回调地址</p>
        </div>
        <div>
          <label className="block text-sm text-gray-400 mb-1.5">支付完成跳转 return_url</label>
          <input className={inputCls} value={form.easypay_return_url}
            onChange={e => setForm({ ...form, easypay_return_url: e.target.value })}
            placeholder="https://yourgame.com/vip" />
        </div>

        <div className="pt-2 flex items-center gap-3">
          <button onClick={save} disabled={saving}
            className="bg-primary hover:bg-blue-600 text-white px-6 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50">
            {saving ? '保存中...' : '💾 保存配置'}
          </button>
          <span className="text-xs text-gray-600">修改即时生效，无需重启服务</span>
        </div>
      </div>

      {/* 提示 */}
      <div className="bg-yellow-500/10 border border-yellow-600/30 rounded-xl p-4 text-sm text-yellow-500">
        ⚠️ 密钥属敏感信息：读取时仅显示后 4 位；输入新密钥才会覆盖，留空保持不变。
      </div>
    </div>
  )
}

// ============ 数据库管理 Tab ============
function DatabaseTab({ showToast }) {
  const [info, setInfo] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    api.get('/config/db/info').then(r => {
      setInfo(r.data)
      setLoading(false)
    }).catch(() => setLoading(false))
  }
  useEffect(() => { load() }, [])

  const backup = async () => {
    try {
      const token = localStorage.getItem('token')
      const res = await fetch('/api/config/db/backup', {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (!res.ok) throw new Error('下载失败')
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `backup-${new Date().toISOString().slice(0, 10)}.db`
      a.click()
      URL.revokeObjectURL(url)
      showToast('✅ 数据库备份已开始下载')
    } catch (err) {
      alert('备份失败: ' + err.message)
    }
  }

  const fmtSize = (b) => b > 1048576 ? (b / 1048576).toFixed(2) + ' MB' : (b / 1024).toFixed(1) + ' KB'

  if (loading) return <div className="text-gray-500">加载中...</div>

  return (
    <div className="max-w-2xl space-y-5">
      {/* 概览卡片 */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-dark rounded-xl border border-gray-800 p-5">
          <div className="text-xs text-gray-500">数据库引擎</div>
          <div className="text-lg font-bold text-white mt-1">SQLite (sql.js)</div>
        </div>
        <div className="bg-dark rounded-xl border border-gray-800 p-5">
          <div className="text-xs text-gray-500">文件大小</div>
          <div className="text-lg font-bold text-white mt-0.5">{info ? fmtSize(info.fileSize) : '-'}</div>
        </div>
        <div className="bg-dark rounded-xl border border-gray-800 p-5">
          <div className="text-xs text-gray-500">最后更新</div>
          <div className="text-sm font-medium text-white mt-1">
            {info?.lastModified ? new Date(info.lastModified).toLocaleString() : '-'}
          </div>
        </div>
      </div>

      {/* 表数据量 */}
      <div className="bg-dark rounded-xl border border-gray-800 p-6">
        <h3 className="text-white font-medium mb-4">各表数据量</h3>
        <div className="grid grid-cols-3 gap-3">
          {info && Object.entries(info.tables).map(([t, c]) => (
            <div key={t} className="bg-darker rounded-lg px-4 py-3 flex justify-between items-center">
              <span className="text-sm text-gray-400">{t}</span>
              <span className="text-sm font-bold text-primary">{c}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 操作 */}
      <div className="bg-dark rounded-xl border border-gray-800 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-white font-medium">数据库备份</div>
            <div className="text-xs text-gray-500 mt-1">下载完整 data.db 文件，可用于迁移或存档</div>
          </div>
          <button onClick={backup}
            className="bg-green-600 hover:bg-green-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium">
            ⬇️ 下载备份
          </button>
        </div>
        <div className="flex items-center justify-between border-t border-gray-800 pt-4">
          <div>
            <div className="text-white font-medium">刷新统计</div>
            <div className="text-xs text-gray-500 mt-1">重新读取数据库文件信息</div>
          </div>
          <button onClick={load}
            className="bg-gray-700 hover:bg-gray-600 text-white px-6 py-2.5 rounded-lg text-sm">
            🔄 刷新
          </button>
        </div>
      </div>

      <div className="bg-blue-500/10 border border-blue-600/30 rounded-xl p-4 text-sm text-blue-400">
        💡 生产环境建议：配置 cron 每日自动备份 data.db（见 docs/SETUP.md 第 3.9 节）。
        文件路径：<code className="text-gray-300">{info?.dbPath}</code>
      </div>
    </div>
  )
}

// ============ 价格与充值 Tab ============
function ShopTab({ showToast }) {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    prices: { monthly: 28, yearly: 88, lifetime: 258 },
    coin_exchange_rate: 10,
    coin_packages: [],
    recharge_enabled: true,
  })

  useEffect(() => {
    api.get('/config/shop').then(r => {
      setForm(r.data)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  const setPrice = (k, v) => setForm({ ...form, prices: { ...form.prices, [k]: v } })

  const setPkg = (i, field, v) => {
    const arr = [...form.coin_packages]
    arr[i] = { ...arr[i], [field]: v }
    setForm({ ...form, coin_packages: arr })
  }
  const addPkg = () => setForm({ ...form, coin_packages: [...form.coin_packages, { amount: 0, coins: 0, tag: '' }] })
  const delPkg = (i) => setForm({ ...form, coin_packages: form.coin_packages.filter((_, idx) => idx !== i) })

  const save = async () => {
    setSaving(true)
    try {
      await api.put('/config/shop', form)
      showToast('✅ 商城配置已保存，前台即时生效')
    } catch (err) {
      alert(err.response?.data?.message || '保存失败')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="text-gray-500">加载中...</div>

  const inputCls = "w-full bg-darker border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:border-primary focus:outline-none"

  return (
    <div className="max-w-3xl space-y-5">
      {/* 会员价格 */}
      <div className="bg-dark rounded-xl border border-gray-800 p-6">
        <h3 className="text-white font-medium mb-1">会员价格（象币）</h3>
        <p className="text-xs text-gray-500 mb-4">修改后前台 /vip 页面与下单价格立即生效</p>
        <div className="grid grid-cols-3 gap-4">
          {[
            { k: 'monthly', label: '🌟 月卡' },
            { k: 'yearly', label: '⭐ 年卡' },
            { k: 'lifetime', label: '👑 终身' },
          ].map(p => (
            <div key={p.k}>
              <label className="block text-sm text-gray-400 mb-1.5">{p.label}</label>
              <input type="number" min="0" step="1" className={inputCls}
                value={form.prices[p.k]}
                onChange={e => setPrice(p.k, e.target.value)} />
            </div>
          ))}
        </div>
      </div>

      {/* 充值设置 */}
      <div className="bg-dark rounded-xl border border-gray-800 p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-white font-medium">象币充值</h3>
            <p className="text-xs text-gray-500 mt-1">用户用人民币购买象币，象币再用于开通会员</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-400">开放充值</span>
            <button
              onClick={() => setForm({ ...form, recharge_enabled: !form.recharge_enabled })}
              className={`w-12 h-6 rounded-full transition relative ${form.recharge_enabled ? 'bg-green-600' : 'bg-gray-700'}`}
            >
              <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-all ${form.recharge_enabled ? 'left-6' : 'left-0.5'}`} />
            </button>
          </div>
        </div>
        <div className="mb-4">
          <label className="block text-sm text-gray-400 mb-1.5">充值比例（1 元 = N 象币，仅供参考展示）</label>
          <input type="number" min="1" className={`${inputCls} w-40`}
            value={form.coin_exchange_rate}
            onChange={e => setForm({ ...form, coin_exchange_rate: e.target.value })} />
        </div>

        {/* 档位编辑 */}
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm text-gray-400">充值档位</label>
          <button onClick={addPkg} className="text-xs bg-gray-700 hover:bg-gray-600 text-white px-3 py-1.5 rounded-lg">
            + 添加档位
          </button>
        </div>
        <div className="space-y-2">
          <div className="grid grid-cols-12 gap-2 text-xs text-gray-500 px-1">
            <span className="col-span-3">金额（元）</span>
            <span className="col-span-3">到账象币</span>
            <span className="col-span-5">标签（如「送20币」）</span>
            <span className="col-span-1"></span>
          </div>
          {form.coin_packages.map((p, i) => (
            <div key={i} className="grid grid-cols-12 gap-2 items-center">
              <input type="number" min="0" className={`${inputCls} col-span-3`}
                value={p.amount} onChange={e => setPkg(i, 'amount', e.target.value)} />
              <input type="number" min="0" className={`${inputCls} col-span-3`}
                value={p.coins} onChange={e => setPkg(i, 'coins', e.target.value)} />
              <input className={`${inputCls} col-span-5`}
                value={p.tag || ''} onChange={e => setPkg(i, 'tag', e.target.value)} placeholder="可选标签" />
              <button onClick={() => delPkg(i)}
                className="col-span-1 text-red-400 hover:text-red-300 text-center">✕</button>
            </div>
          ))}
          {form.coin_packages.length === 0 && (
            <p className="text-xs text-gray-600 text-center py-3">暂无档位，点击「添加档位」创建</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button onClick={save} disabled={saving}
          className="bg-primary hover:bg-blue-600 text-white px-6 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50">
          {saving ? '保存中...' : '💾 保存配置'}
        </button>
        <span className="text-xs text-gray-600">保存后前台价格、充值档位立即更新</span>
      </div>
    </div>
  )
}

// ============ 站点信息 Tab ============
function SiteTab({ showToast }) {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({})

  const GROUPS = [
    {
      title: '🏠 基础信息', fields: [
        { key: 'site_name', label: '站点名称', hint: '显示在浏览器标题、导航栏与页脚' },
        { key: 'site_slogan', label: '站点口号', hint: '简短宣传语' },
        { key: 'site_logo', label: '站点 Logo', hint: '推荐 PNG/SVG 透明底，高度约 36-48px；留空显示默认文字 Logo', image: true },
        { key: 'site_description', label: '站点简介', hint: '显示在页脚', textarea: true },
      ]
    },
    {
      title: '🔍 SEO 设置', fields: [
        { key: 'seo_title', label: '浏览器标题', hint: '留空则使用站点名称' },
        { key: 'seo_keywords', label: 'SEO 关键词', hint: '多个关键词用英文逗号分隔' },
        { key: 'seo_description', label: 'SEO 描述', hint: '留空则使用站点简介', textarea: true },
      ]
    },
    {
      title: '🎯 首页展示', fields: [
        { key: 'hero_title', label: '首页大标题', hint: 'Hero 横幅主标题' },
        { key: 'hero_subtitle', label: '首页副标题', hint: 'Hero 横幅副标题' },
        { key: 'announcement_bar', label: '首页顶部公告条', hint: '留空则不显示公告条' },
      ]
    },
    {
      title: '📄 页脚设置', fields: [
        { key: 'footer_about', label: '「关于我们」文案', hint: '', textarea: true },
        { key: 'copyright_text', label: '版权信息', hint: '留空默认显示 ©年份 站点名称' },
        { key: 'icp', label: 'ICP 备案号', hint: '如：京ICP备xxxxxx号-1' },
        { key: 'icp_police', label: '公安备案号', hint: '如：京公网安备 xxxxx 号' },
      ]
    },
    {
      title: '📞 联系方式', fields: [
        { key: 'contact_qq', label: '联系 QQ', hint: '' },
        { key: 'contact_wechat', label: '联系微信', hint: '' },
        { key: 'contact_email', label: '联系邮箱', hint: '' },
        { key: 'contact_tg', label: 'Telegram 群链接', hint: '完整 https:// 链接' },
        { key: 'kefu_url', label: '在线客服链接', hint: '完整 https:// 链接' },
      ]
    },
    {
      title: '💰 赞助横幅（首页+会员页）', fields: [
        { key: 'sponsor_enabled', label: '显示赞助横幅', hint: '关闭后首页赞助区块整块隐藏', checkbox: true },
        { key: 'sponsor_badge', label: '徽章文字', hint: '默认「限时优惠」，留空则不显示徽章' },
        { key: 'sponsor_title', label: '主标题', hint: '默认「🐘 赞助小象，让我们走的更远」' },
        { key: 'sponsor_text', label: '副文案', hint: '', textarea: true },
      ]
    },
    {
      title: '🛠️ 高级', fields: [
        { key: 'analytics_code', label: '第三方统计代码', hint: '如百度统计/51LA，原样粘贴 script 标签，前台自动注入', textarea: true },
      ]
    },
    {
      title: '🖼️ 封面匹配渠道（补全封面用）', fields: [
        { key: 'rawg_api_key', label: 'RAWG.io API Key', hint: '免费注册 https://rawg.io/apidocs — 覆盖 NS/PS/Xbox/PC，含封面+简介，强烈建议配置（NS 游戏主要靠它）' },
        { key: 'steamgriddb_api_key', label: 'SteamGridDB API Key', hint: '免费注册 https://www.steamgriddb.com/profile/preferences/api — 高质量封面兜底（仅图无简介）' },
      ]
    },
  ]

  useEffect(() => {
    api.get('/config/site').then(r => {
      setForm(r.data)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  const save = async () => {
    setSaving(true)
    try {
      await api.put('/config/site', form)
      showToast('✅ 站点信息已保存，前台即时生效')
    } catch (e) {
      alert(e.message || '保存失败')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="text-gray-500">加载中...</div>

  const inputCls = "w-full bg-darker border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:border-primary focus:outline-none"

  return (
    <div className="max-w-2xl space-y-5">
      {GROUPS.map(g => (
        <div key={g.title} className="bg-dark rounded-xl border border-gray-800 p-6">
          <h3 className="text-white font-medium mb-4">{g.title}</h3>
          <div className="space-y-4">
            {g.fields.map(f => (
              <div key={f.key}>
                <label className="block text-sm text-gray-400 mb-1.5">{f.label}</label>
                {f.image ? (
                  <LogoUploader value={form[f.key] || ''} onChange={url => setForm({ ...form, [f.key]: url })} />
                ) : f.checkbox ? (
                  <label className="flex items-center gap-2 cursor-pointer py-2">
                    <input type="checkbox" className="w-4 h-4 accent-yellow-500"
                      checked={form[f.key] !== '0'}
                      onChange={e => setForm({ ...form, [f.key]: e.target.checked ? '1' : '0' })} />
                    <span className="text-sm text-gray-400">{form[f.key] !== '0' ? '已开启' : '已关闭'}</span>
                  </label>
                ) : f.textarea ? (
                  <textarea rows={f.key === 'analytics_code' ? 4 : 2} className={`${inputCls} resize-y ${f.key === 'analytics_code' ? 'font-mono text-xs' : ''}`}
                    value={form[f.key] || ''}
                    onChange={e => setForm({ ...form, [f.key]: e.target.value })} />
                ) : (
                  <input className={inputCls}
                    value={form[f.key] || ''}
                    onChange={e => setForm({ ...form, [f.key]: e.target.value })} />
                )}
                {f.hint && <p className="text-xs text-gray-600 mt-1">{f.hint}</p>}
              </div>
            ))}
          </div>
        </div>
      ))}

      <div className="flex items-center gap-3 sticky bottom-4">
        <button onClick={save} disabled={saving}
          className="bg-primary hover:bg-blue-600 text-white px-6 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50 shadow-lg">
          {saving ? '保存中...' : '💾 保存全部配置'}
        </button>
        <span className="text-xs text-gray-600">共 {GROUPS.reduce((n, g) => n + g.fields.length, 0)} 项配置，保存后前台即时生效</span>
      </div>
    </div>
  )
}

// Logo 上传组件：本地选择 → 即时预览 → 上传到 /uploads → 写回配置
function LogoUploader({ value, onChange }) {
  const [uploading, setUploading] = useState(false)
  const [preview, setPreview] = useState('')

  const handleSelect = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.size > 5 * 1024 * 1024) { alert('Logo 图片不能超过 5MB'); return }
    setPreview(URL.createObjectURL(file))
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const token = localStorage.getItem('token')
      const res = await fetch('/api/upload/image', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData
      })
      const data = await res.json()
      if (data.code === 200) {
        onChange(data.data.url)
        setPreview('')
      } else {
        alert(data.message || '上传失败')
        setPreview('')
      }
    } catch (err) {
      alert('上传失败: ' + err.message)
      setPreview('')
    } finally {
      setUploading(false)
    }
  }

  const shown = preview || value

  return (
    <div className="flex items-center gap-4">
      {/* 预览区 */}
      <div className="w-40 h-16 bg-darker rounded-lg border border-gray-700 overflow-hidden flex items-center justify-center shrink-0">
        {shown
          ? <img src={shown} alt="logo" className="max-h-12 max-w-full object-contain" />
          : <span className="text-gray-600 text-xs">未设置</span>}
      </div>
      <div className="space-y-2">
        <div className="flex gap-2">
          <label className={`px-3 py-1.5 rounded-lg text-sm cursor-pointer transition ${uploading ? 'bg-gray-700 text-gray-500' : 'bg-primary/20 text-primary hover:bg-primary/30'}`}>
            {uploading ? '上传中...' : '📁 选择图片'}
            <input type="file" accept="image/*" onChange={handleSelect} className="hidden" disabled={uploading} />
          </label>
          {value && (
            <button type="button" onClick={() => onChange('')}
              className="px-3 py-1.5 rounded-lg text-sm bg-red-500/10 text-red-400 hover:bg-red-500/20 transition">
              清除
            </button>
          )}
        </div>
        {/* 备选：手动填 URL */}
        <input
          className="w-72 bg-darker border border-gray-700 rounded-lg px-3 py-1.5 text-xs text-gray-300 focus:outline-none focus:border-primary"
          placeholder="或直接粘贴图片 URL"
          value={value}
          onChange={e => onChange(e.target.value)} />
      </div>
    </div>
  )
}
