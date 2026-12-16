import { useState, useEffect } from 'react'
import api from '../../api'

export default function AdminCategories() {
  const [categories, setCategories] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({})

  useEffect(() => { loadData() }, [])

  const loadData = async () => {
    try {
      const res = await api.get('/categories/all')
      setCategories(res.data)
    } catch (e) { console.error(e) }
  }

  const openCreate = () => {
    setEditing(null)
    setForm({ name: '', slug: '', icon: '', sort_order: 0, is_show: 1 })
    setShowModal(true)
  }

  const openEdit = (c) => {
    setEditing(c)
    setForm(c)
    setShowModal(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editing) {
        await api.put(`/categories/${editing.id}`, form)
      } else {
        await api.post('/categories', form)
      }
      setShowModal(false)
      loadData()
    } catch (e) { alert(e.message || '保存失败') }
  }

  const handleDelete = async (id) => {
    if (!confirm('确定删除？')) return
    try { await api.delete(`/categories/${id}`); loadData() }
    catch (e) { alert(e.message || '删除失败') }
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">📁 分类管理</h1>
        <button onClick={openCreate} className="bg-primary hover:bg-blue-600 text-white px-5 py-2 rounded-lg">+ 新增分类</button>
      </div>

      <div className="bg-dark rounded-xl border border-gray-800 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-800/50">
            <tr className="text-gray-400">
              <th className="px-4 py-3 text-left">ID</th>
              <th className="px-4 py-3 text-left">名称</th>
              <th className="px-4 py-3 text-left">别名 slug</th>
              <th className="px-4 py-3 text-center">排序</th>
              <th className="px-4 py-3 text-center">显示</th>
              <th className="px-4 py-3 text-center">操作</th>
            </tr>
          </thead>
          <tbody>
            {categories.map(c => (
              <tr key={c.id} className="border-t border-gray-800 hover:bg-gray-800/30">
                <td className="px-4 py-3 text-gray-400">#{c.id}</td>
                <td className="px-4 py-3 font-medium">{c.name}</td>
                <td className="px-4 py-3 text-gray-400">{c.slug}</td>
                <td className="px-4 py-3 text-center">{c.sort_order}</td>
                <td className="px-4 py-3 text-center">{c.is_show ? '✅' : '❌'}</td>
                <td className="px-4 py-3 text-center">
                  <button onClick={() => openEdit(c)} className="text-blue-400 hover:text-blue-300 mr-3">编辑</button>
                  <button onClick={() => handleDelete(c.id)} className="text-red-400 hover:text-red-300">删除</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-dark rounded-xl p-6 w-full max-w-md border border-gray-700">
            <h2 className="text-xl font-bold mb-4">{editing ? '编辑分类' : '新增分类'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">名称 *</label>
                <input type="text" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full bg-darker border border-gray-700 rounded px-3 py-2 text-white" required />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">别名 slug *</label>
                <input type="text" value={form.slug || ''} onChange={e => setForm({ ...form, slug: e.target.value })} className="w-full bg-darker border border-gray-700 rounded px-3 py-2 text-white" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">排序</label>
                  <input type="number" value={form.sort_order || 0} onChange={e => setForm({ ...form, sort_order: e.target.value })} className="w-full bg-darker border border-gray-700 rounded px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">显示</label>
                  <select value={form.is_show ? 1 : 0} onChange={e => setForm({ ...form, is_show: Number(e.target.value) })} className="w-full bg-darker border border-gray-700 rounded px-3 py-2 text-white">
                    <option value={1}>显示</option>
                    <option value={0}>隐藏</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="px-5 py-2 bg-gray-700 rounded">取消</button>
                <button type="submit" className="px-5 py-2 bg-primary hover:bg-blue-600 rounded">{editing ? '更新' : '创建'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
