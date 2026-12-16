import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="container mx-auto px-4 py-20 text-center">
      <div className="text-8xl mb-4">404</div>
      <h1 className="text-2xl font-bold mb-4">页面不存在</h1>
      <p className="text-gray-400 mb-8">您访问的页面不存在或已被移除</p>
      <Link to="/" className="btn-primary">返回首页</Link>
    </div>
  )
}
