import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', password: '', confirmPassword: '', email: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password !== form.confirmPassword) {
      setError('两次密码不一致')
      return
    }
    setLoading(true)
    try {
      await register({ username: form.username, password: form.password, email: form.email })
      alert('注册成功，请登录')
      navigate('/login')
    } catch (e) {
      setError(e.message || '注册失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto px-4 py-12 max-w-md">
      <div className="bg-dark rounded-2xl p-8 shadow-xl">
        <h1 className="text-2xl font-bold text-center mb-6 gradient-text">用户注册</h1>

        {error && (
          <div className="bg-red-900/50 text-red-300 px-4 py-2 rounded mb-4 text-sm">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">用户名 *</label>
            <input name="username" value={form.username} onChange={handleChange} className="w-full bg-gray-800 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" placeholder="3-20个字符" required />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">密码 *</label>
            <input name="password" type="password" value={form.password} onChange={handleChange} className="w-full bg-gray-800 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" placeholder="至少6位" required />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">确认密码 *</label>
            <input name="confirmPassword" type="password" value={form.confirmPassword} onChange={handleChange} className="w-full bg-gray-800 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" required />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">邮箱（选填）</label>
            <input name="email" type="email" value={form.email} onChange={handleChange} className="w-full bg-gray-800 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" placeholder="用于找回密码" />
          </div>
          <button type="submit" disabled={loading} className="w-full btn-primary py-2 font-bold disabled:opacity-50">
            {loading ? '注册中...' : '注 册'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-400 mt-6">
          已有账号？<Link to="/login" className="text-primary hover:underline">立即登录</Link>
        </p>
      </div>
    </div>
  )
}
