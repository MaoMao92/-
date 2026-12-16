import { useState, useEffect } from 'react'
import api from '../api'

export default function Faq() {
  const [faqs, setFaqs] = useState([])
  const [openId, setOpenId] = useState(null)

  useEffect(() => {
    api.get('/faqs').then(res => setFaqs(res.data)).catch(() => {})
  }, [])

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <h1 className="text-2xl font-bold mb-6 text-center">常见问题</h1>
      <div className="space-y-3">
        {faqs.map(faq => (
          <div key={faq.id} className="bg-dark rounded-lg overflow-hidden">
            <button
              onClick={() => setOpenId(openId === faq.id ? null : faq.id)}
              className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-800"
            >
              <span className="font-medium">Q: {faq.question}</span>
              <span className={`transition-transform ${openId === faq.id ? 'rotate-180' : ''}`}>▼</span>
            </button>
            {openId === faq.id && (
              <div className="px-4 pb-4 text-gray-400 text-sm">
                A: {faq.answer}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
