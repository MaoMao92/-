import { createContext, useContext, useState, useEffect } from 'react'
import api from '../api'

const ConfigContext = createContext()

const CACHE_KEY = 'site_config_cache'

// 同步读缓存配置，刷新时首屏直接用上次的配置，避免闪显默认站点信息
function getCachedConfig() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY)) || {}
  } catch {
    return {}
  }
}

export function ConfigProvider({ children }) {
  const [config, setConfig] = useState(getCachedConfig)
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // 首屏先应用缓存配置的 SEO/图标
    const cached = getCachedConfig()
    if (cached.site_name || cached.seo_title) {
      applySeo(cached)
      applyFavicon(cached.site_logo)
    }
    loadConfig()
    loadCategories()
  }, [])

  const loadConfig = async () => {
    try {
      const res = await api.get('/config/public')
      setConfig(res.data)
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(res.data)) } catch { /* 忽略 */ }
      applySeo(res.data)
      applyFavicon(res.data.site_logo)
      injectAnalytics(res.data.analytics_code)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const loadCategories = async () => {
    try {
      const res = await api.get('/categories')
      setCategories(res.data)
    } catch (e) {
      console.error(e)
    }
  }

  return (
    <ConfigContext.Provider value={{ config, categories, loading, loadConfig }}>
      {children}
    </ConfigContext.Provider>
  )
}

export const useConfig = () => useContext(ConfigContext)

// ====== SEO 与统计代码注入 ======
function applySeo(config) {
  // 浏览器标题
  document.title = config.seo_title || config.site_name || '游戏资源站'
  // meta 描述/关键词
  setMeta('description', config.seo_description || config.site_description || '')
  setMeta('keywords', config.seo_keywords || '')
}

function setMeta(name, content) {
  if (!content) return
  let el = document.querySelector(`meta[name="${name}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute('name', name)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

// 站点 Logo 同步为浏览器标签页图标
function applyFavicon(logoUrl) {
  if (!logoUrl) return
  let link = document.querySelector("link[rel~='icon']")
  if (!link) {
    link = document.createElement('link')
    link.rel = 'icon'
    document.head.appendChild(link)
  }
  link.href = logoUrl
}

let analyticsInjected = false
function injectAnalytics(code) {
  if (!code || analyticsInjected) return
  analyticsInjected = true
  try {
    // 用临时容器解析 HTML，重建 script 标签使其执行
    const container = document.createElement('div')
    container.innerHTML = code
    Array.from(container.childNodes).forEach(node => {
      if (node.tagName === 'SCRIPT') {
        const s = document.createElement('script')
        if (node.src) {
          s.src = node.src
        } else {
          s.textContent = node.textContent
        }
        document.body.appendChild(s)
      } else {
        document.body.appendChild(node.cloneNode(true))
      }
    })
  } catch (e) {
    console.error('统计代码注入失败:', e)
  }
}
