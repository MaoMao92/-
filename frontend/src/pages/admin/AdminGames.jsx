import { useState, useEffect, useRef } from 'react'
import api from '../../api'
import Pagination from '../../components/Pagination'

export default function AdminGames() {
  const [games, setGames] = useState([])
  const [categories, setCategories] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [keyword, setKeyword] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({})
  const [loading, setLoading] = useState(false)
  const [importing, setImporting] = useState(false)
  const [coverTask, setCoverTask] = useState(null)
  const [selected, setSelected] = useState(new Set())
  const [batchDeleting, setBatchDeleting] = useState(false)
  const importRef = useRef(null)

  // 勾选管理
  const toggleSelect = (id) => {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }
  const toggleSelectAll = () => {
    setSelected(prev => prev.size === games.length ? new Set() : new Set(games.map(g => g.id)))
  }

  // 批量删除
  const handleBatchDelete = async () => {
    if (selected.size === 0) return
    if (!confirm(`⚠️ 确定删除选中的 ${selected.size} 个游戏？此操作不可恢复！`)) return
    setBatchDeleting(true)
    try {
      const res = await api.post('/games/admin/batch-delete', { ids: [...selected] })
      alert('✅ ' + res.message)
      setSelected(new Set())
      loadData()
    } catch (e) {
      alert('❌ ' + (e.response?.data?.message || e.message))
    } finally {
      setBatchDeleting(false)
    }
  }

  // Steam 封面补全任务
  const startCoverTask = async () => {
    if (!confirm('从 Steam 匹配游戏封面与简介？\n每次补全 200 条（约 3 分钟），可重复点击直到全部完成。')) return
    try {
      const res = await api.post('/games/admin/fetch-covers', { limit: 200 })
      setCoverTask(res.data)
    } catch (e) {
      alert('❌ ' + (e.response?.data?.message || e.message))
    }
  }

  // 轮询封面任务进度
  useEffect(() => {
    if (!coverTask?.running) return
    const timer = setInterval(async () => {
      try {
        const res = await api.get('/games/admin/fetch-covers/status')
        setCoverTask(res.data)
        if (!res.data.running) {
          clearInterval(timer)
          const d = res.data
          alert(`✅ 封面补全完成：处理 ${d.processed} 条，匹配 ${d.matched} 个\n（Steam ${d.bySteam || 0} / RAWG ${d.byRawg || 0} / SteamGridDB ${d.bySgdb || 0}）\n💡 想提高匹配率？去「系统设置 → 高级」配置 RAWG / SteamGridDB 免费 API Key`)
          loadData()
        }
      } catch { /* 忽略 */ }
    }, 3000)
    return () => clearInterval(timer)
  }, [coverTask?.running])

  // 批量导入：上传腾讯文档导出的 Excel
  const handleImport = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = '' // 允许重复选择同一文件
    if (!file) return
    if (!confirm(`确定导入「${file.name}」？\n按标题自动去重，已存在的游戏会跳过。`)) return
    setImporting(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await api.post('/games/admin/import', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 120000,
      })
      alert('✅ ' + res.message)
      loadData()
    } catch (err) {
      alert('❌ ' + (err.response?.data?.message || err.message || '导入失败'))
    } finally {
      setImporting(false)
    }
  }

  useEffect(() => {
    loadData()
    setSelected(new Set()) // 翻页/搜索时清空选择
    api.get('/categories/all').then(res => setCategories(res.data)).catch(() => {})
  }, [page, keyword])

  const loadData = async () => {
    try {
      const res = await api.get('/games/admin/list', { params: { page, pageSize: 15, keyword } })
      setGames(res.data.list)
      setTotal(res.data.total)
    } catch (e) {
      console.error(e)
    }
  }

  const openCreate = () => {
    setEditing(null)
    setForm({
      title: '', slug: '', cover_image: '', images: [], description: '', content: '',
      version: '', size: '', language: '简体中文', category_ids: [],
      is_hot: false, is_free: false, is_online: false, is_limited: false,
      price: 0, download_urls: [], status: 1
    })
    setShowModal(true)
  }

  const openEdit = async (g) => {
    try {
      const res = await api.get(`/games/admin/${g.id}`)
      setEditing(res.data)
      setForm(res.data)
      setShowModal(true)
    } catch (e) {
      alert(e.message || '加载失败')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title || !form.slug) {
      alert('标题和别名必填')
      return
    }
    setLoading(true)
    try {
      const payload = {
        ...form,
        category_ids: Array.isArray(form.category_ids) ? form.category_ids : [],
        images: Array.isArray(form.images) ? form.images : [],
        download_urls: Array.isArray(form.download_urls) ? form.download_urls : [],
        is_hot: form.is_hot ? 1 : 0,
        is_free: form.is_free ? 1 : 0,
        is_online: form.is_online ? 1 : 0,
        is_limited: form.is_limited ? 1 : 0,
        price: Number(form.price) || 0,
        status: form.status ? 1 : 0,
      }

      if (editing) {
        await api.put(`/games/${editing.id}`, payload)
        alert('更新成功')
      } else {
        await api.post('/games', payload)
        alert('创建成功')
      }
      setShowModal(false)
      loadData()
    } catch (e) {
      alert(e.message || '保存失败')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('确定删除？此操作不可恢复')) return
    try {
      await api.delete(`/games/${id}`)
      alert('删除成功')
      loadData()
    } catch (e) {
      alert(e.message || '删除失败')
    }
  }

  const toggleCategory = (catId) => {
    const ids = form.category_ids || []
    setForm({
      ...form,
      category_ids: ids.includes(catId) ? ids.filter(i => i !== catId) : [...ids, catId]
    })
  }

  const totalPages = Math.ceil(total / 15)

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">🎮 游戏管理</h1>
        <div className="flex gap-3 items-center">
          {coverTask?.running ? (
            <span className="text-xs text-yellow-400 bg-yellow-500/10 border border-yellow-600/30 rounded-lg px-3 py-2">
              🖼️ 封面补全中 {coverTask.processed}/{coverTask.total}（匹配 {coverTask.matched}）
            </span>
          ) : (
            <button onClick={startCoverTask}
              className="bg-purple-600 hover:bg-purple-500 text-white px-5 py-2 rounded-lg font-medium">
              🖼️ 补全封面
            </button>
          )}
          <button onClick={() => importRef.current?.click()} disabled={importing}
            className="bg-green-600 hover:bg-green-500 text-white px-5 py-2 rounded-lg font-medium disabled:opacity-50">
            {importing ? '⏳ 导入中...' : '📥 批量导入'}
          </button>
          <button onClick={openCreate} className="bg-primary hover:bg-blue-600 text-white px-5 py-2 rounded-lg font-medium">
            + 新增游戏
          </button>
        </div>
        {/* 隐藏的文件选择：导入腾讯文档导出的 Excel */}
        <input ref={importRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={handleImport} />
      </div>

      {/* 搜索 */}
      <div className="mb-4">
        <input
          type="text"
          placeholder="搜索游戏标题..."
          value={keyword}
          onChange={e => { setKeyword(e.target.value); setPage(1) }}
          className="bg-dark border border-gray-700 rounded-lg px-4 py-2 w-80 focus:border-primary focus:outline-none text-white"
        />
      </div>

      {/* 批量操作工具条（选中时显示） */}
      {selected.size > 0 && (
        <div className="mb-4 flex items-center gap-4 bg-red-500/10 border border-red-500/40 rounded-xl px-4 py-3">
          <span className="text-sm text-red-300">已选 <b>{selected.size}</b> 个游戏</span>
          <button onClick={handleBatchDelete} disabled={batchDeleting}
            className="bg-red-600 hover:bg-red-500 text-white px-4 py-1.5 rounded-lg text-sm font-medium disabled:opacity-50">
            {batchDeleting ? '删除中...' : '🗑️ 批量删除'}
          </button>
          <button onClick={() => setSelected(new Set())}
            className="text-gray-400 hover:text-white text-sm">
            取消选择
          </button>
        </div>
      )}

      {/* 表格 */}
      <div className="bg-dark rounded-xl border border-gray-800 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-800/50">
            <tr className="text-gray-400">
              <th className="px-3 py-3 w-10">
                <input type="checkbox" className="accent-red-500 w-4 h-4 cursor-pointer"
                  checked={games.length > 0 && selected.size === games.length}
                  onChange={toggleSelectAll} />
              </th>
              <th className="px-4 py-3 text-left">ID</th>
              <th className="px-4 py-3 text-left">标题</th>
              <th className="px-4 py-3 text-left">版本</th>
              <th className="px-4 py-3 text-center">热门</th>
              <th className="px-4 py-3 text-center">免费</th>
              <th className="px-4 py-3 text-center">限定</th>
              <th className="px-4 py-3 text-center">状态</th>
              <th className="px-4 py-3 text-center">操作</th>
            </tr>
          </thead>
          <tbody>
            {games.map(g => (
              <tr key={g.id} className={`border-t border-gray-800 hover:bg-gray-800/30 ${selected.has(g.id) ? 'bg-red-500/5' : ''}`}>
                <td className="px-3 py-3">
                  <input type="checkbox" className="accent-red-500 w-4 h-4 cursor-pointer"
                    checked={selected.has(g.id)}
                    onChange={() => toggleSelect(g.id)} />
                </td>
                <td className="px-4 py-3 text-gray-400">#{g.id}</td>
                <td className="px-4 py-3 font-medium">
                  <div className="flex items-center gap-2">
                    {g.cover_image && <img src={g.cover_image} className="w-10 h-10 object-cover rounded" />}
                    <span>{g.title}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-gray-400">{g.version || '-'}</td>
                <td className="px-4 py-3 text-center">{g.is_hot ? '🔥' : ''}</td>
                <td className="px-4 py-3 text-center">{g.is_free ? '🟢' : ''}</td>
                <td className="px-4 py-3 text-center">{g.is_limited ? '💎' : ''}</td>
                <td className="px-4 py-3 text-center">
                  {g.status ? (
                    <span className="text-green-400">上架</span>
                  ) : (
                    <span className="text-gray-500">下架</span>
                  )}
                </td>
                <td className="px-4 py-3 text-center">
                  <button onClick={() => openEdit(g)} className="text-blue-400 hover:text-blue-300 mr-3">编辑</button>
                  <button onClick={() => handleDelete(g.id)} className="text-red-400 hover:text-red-300">删除</button>
                </td>
              </tr>
            ))}
            {games.length === 0 && (
              <tr><td colSpan="9" className="px-4 py-12 text-center text-gray-500">暂无数据</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* 分页 */}
      <Pagination page={page} total={total} pageSize={15} onChange={setPage} />

      {/* 表单弹窗 */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-dark rounded-xl p-6 max-w-3xl w-full max-h-[90vh] overflow-auto border border-gray-700">
            <h2 className="text-xl font-bold mb-6">{editing ? '编辑游戏' : '新增游戏'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">标题 *</label>
                  <input
                    type="text"
                    value={form.title || ''}
                    onChange={e => setForm({ ...form, title: e.target.value })}
                    className="w-full bg-darker border border-gray-700 rounded px-3 py-2 text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">别名 slug *</label>
                  <input
                    type="text"
                    value={form.slug || ''}
                    onChange={e => setForm({ ...form, slug: e.target.value })}
                    className="w-full bg-darker border border-gray-700 rounded px-3 py-2 text-white"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">版本</label>
                  <input type="text" value={form.version || ''} onChange={e => setForm({ ...form, version: e.target.value })} className="w-full bg-darker border border-gray-700 rounded px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">大小</label>
                  <input type="text" value={form.size || ''} onChange={e => setForm({ ...form, size: e.target.value })} className="w-full bg-darker border border-gray-700 rounded px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">语言</label>
                  <input type="text" value={form.language || ''} onChange={e => setForm({ ...form, language: e.target.value })} className="w-full bg-darker border border-gray-700 rounded px-3 py-2 text-white" />
                </div>
              </div>

              {/* 封面图上传（支持文件选择 + 预览 + URL 手动输入） */}
              <div>
                <label className="block text-sm text-gray-400 mb-2">封面图</label>
                <CoverUploader
                  value={form.cover_image}
                  onChange={url => setForm({ ...form, cover_image: url })}
                  token={localStorage.getItem('token')}
                />
              </div>

              {/* 多图上传 */}
              <div>
                <label className="block text-sm text-gray-400 mb-2">游戏截图（多张可选）</label>
                <MultiImageUploader
                  value={form.images || []}
                  onChange={urls => setForm({ ...form, images: urls })}
                  token={localStorage.getItem('token')}
                />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">游戏简介</label>
                <textarea value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} rows="3" className="w-full bg-darker border border-gray-700 rounded px-3 py-2 text-white" />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-2">分类</label>
                <div className="flex flex-wrap gap-2">
                  {categories.map(c => (
                    <label key={c.id} className="flex items-center gap-1 text-sm bg-darker px-3 py-1.5 rounded border border-gray-700 cursor-pointer">
                      <input type="checkbox" checked={(form.category_ids || []).includes(c.id)} onChange={() => toggleCategory(c.id)} />
                      <span>{c.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { key: 'is_hot', label: '🔥 热门' },
                  { key: 'is_free', label: '🟢 免费' },
                  { key: 'is_online', label: '🎮 联机' },
                  { key: 'is_limited', label: '💎 限定资源' },
                ].map(opt => (
                  <label key={opt.key} className="flex items-center gap-2 bg-darker px-3 py-2 rounded border border-gray-700 cursor-pointer">
                    <input type="checkbox" checked={!!form[opt.key]} onChange={e => setForm({ ...form, [opt.key]: e.target.checked })} />
                    <span className="text-sm">{opt.label}</span>
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">限定资源价格(象币)</label>
                  <input type="number" value={form.price || 0} onChange={e => setForm({ ...form, price: e.target.value })} className="w-full bg-darker border border-gray-700 rounded px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">状态</label>
                  <select value={form.status ? 1 : 0} onChange={e => setForm({ ...form, status: Number(e.target.value) })} className="w-full bg-darker border border-gray-700 rounded px-3 py-2 text-white">
                    <option value={1}>上架</option>
                    <option value={0}>下架</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">下载链接（JSON 格式）</label>
                <textarea
                  value={typeof form.download_urls === 'string' ? form.download_urls : JSON.stringify(form.download_urls || [], null, 2)}
                  onChange={e => {
                    try { setForm({ ...form, download_urls: JSON.parse(e.target.value) }) }
                    catch { setForm({ ...form, download_urls: e.target.value }) }
                  }}
                  rows="4"
                  className="w-full bg-darker border border-gray-700 rounded px-3 py-2 text-white font-mono text-xs"
                  placeholder='[{"name":"百度网盘","url":"https://..."}]'
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="px-5 py-2 bg-gray-700 hover:bg-gray-600 rounded">取消</button>
                <button type="submit" disabled={loading} className="px-5 py-2 bg-primary hover:bg-blue-600 rounded disabled:opacity-50">
                  {loading ? '保存中...' : (editing ? '更新' : '创建')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

// ============ 封面图上传组件 ============
function CoverUploader({ value, onChange, token }) {
  const [preview, setPreview] = useState(value || '')
  const [uploading, setUploading] = useState(false)
  const [localFile, setLocalFile] = useState(null)

  // 同步外部 value
  useEffect(() => { setPreview(value || '') }, [value])

  const handleSelect = (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > 10 * 1024 * 1024) {
      alert('文件不能超过 10MB')
      return
    }
    setLocalFile(file)
    const reader = new FileReader()
    reader.onload = () => setPreview(reader.result)
    reader.readAsDataURL(file)
  }

  const handleUpload = async () => {
    if (!localFile) {
      // 如果没有文件但有 URL 输入，直接用 URL
      if (preview && !preview.startsWith('data:')) {
        onChange(preview)
      }
      return
    }
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', localFile)
      const res = await fetch('/api/upload/image', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData
      })
      const data = await res.json()
      if (data.code === 200) {
        onChange(data.data.url)
        setPreview(data.data.url)
        setLocalFile(null)
      } else {
        alert(data.message || '上传失败')
      }
    } catch (err) {
      alert('上传失败: ' + err.message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div>
      <div className="flex gap-4">
        {/* 预览区 */}
        <div className="shrink-0 w-32 h-44 bg-darker rounded-lg border border-gray-700 overflow-hidden flex items-center justify-center">
          {preview ? (
            <img src={preview} alt="封面预览" className="w-full h-full object-cover" />
          ) : (
            <span className="text-gray-600 text-xs text-center px-2">暂无封面</span>
          )}
        </div>
        {/* 操作区 */}
        <div className="flex-1 space-y-2">
          <div className="flex gap-2">
            <label className="cursor-pointer bg-darker border border-gray-700 hover:border-primary text-gray-300 hover:text-white px-4 py-2 rounded text-sm transition">
              📁 选择文件
              <input type="file" accept="image/*" onChange={handleSelect} className="hidden" />
            </label>
            {localFile && (
              <button
                onClick={handleUpload}
                disabled={uploading}
                className="bg-primary hover:bg-blue-600 text-white px-4 py-2 rounded text-sm disabled:opacity-50"
              >
                {uploading ? '上传中...' : '⬆️ 上传'}
              </button>
            )}
            {(preview || value) && (
              <button
                onClick={() => { setPreview(''); setLocalFile(null); onChange('') }}
                className="bg-gray-700 hover:bg-gray-600 text-gray-300 px-3 py-2 rounded text-sm"
              >
                🗑️ 清除
              </button>
            )}
          </div>
          {/* URL 手动输入（作为备选） */}
          <input
            type="text"
            value={preview && !preview.startsWith('data:') ? preview : ''}
            onChange={e => setPreview(e.target.value)}
            onBlur={() => !localFile && onChange(preview)}
            placeholder="或直接粘贴图片 URL..."
            className="w-full bg-darker border border-gray-700 rounded px-3 py-2 text-white text-sm"
          />
          {localFile && <p className="text-xs text-yellow-500">✓ 已选择本地文件: {localFile.name}（点击上传）</p>}
        </div>
      </div>
    </div>
  )
}

// ============ 多图上传组件 ============
function MultiImageUploader({ value = [], onChange, token }) {
  const [uploading, setUploading] = useState(false)

  const handleSelect = async (e) => {
    const files = Array.from(e.target.files)
    if (files.length === 0) return
    if (files.length > 20) { alert('最多上传 20 张'); return }
    setUploading(true)
    try {
      const formData = new FormData()
      files.forEach(f => formData.append('files', f))
      const res = await fetch('/api/upload/images', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData
      })
      const data = await res.json()
      if (data.code === 200) {
        onChange([...value, ...data.data.urls])
      } else {
        alert(data.message || '上传失败')
      }
    } catch (err) {
      alert('上传失败: ' + err.message)
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const removeAt = (idx) => {
    onChange(value.filter((_, i) => i !== idx))
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-2">
        {value.map((url, idx) => (
          <div key={idx} className="relative group">
            <img src={url} alt="" className="w-20 h-20 object-cover rounded border border-gray-700" />
            <button
              type="button"
              onClick={() => removeAt(idx)}
              className="absolute -top-1 -right-1 w-5 h-5 bg-red-600 rounded-full text-white text-xs opacity-0 group-hover:opacity-100 transition"
            >
              ✕
            </button>
          </div>
        ))}
        <label className="w-20 h-20 flex items-center justify-center bg-darker border-2 border-dashed border-gray-600 hover:border-primary rounded cursor-pointer text-gray-500 hover:text-primary text-xs transition">
          {uploading ? '上传中...' : '+ 添加'}
          <input type="file" accept="image/*" multiple onChange={handleSelect} className="hidden" disabled={uploading} />
        </label>
      </div>
      {value.length > 0 && <p className="text-xs text-gray-500">共 {value.length} 张（悬停可删除）</p>}
    </div>
  )
}
