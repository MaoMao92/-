import { useState, useEffect, useCallback } from 'react'

/**
 * 监听容器宽度，按卡片最小宽度计算网格列数。
 * 用法：const [gridRef, cols] = useGridColumns(200, 16)
 * 然后每页数量取 cols 的整数倍 → 末行永远满行无留白。
 * 注意：用 callback ref 而非 useRef+useEffect，因为网格容器常在 loading 后才挂载。
 */
export default function useGridColumns(minCardWidth = 200, gap = 16) {
  const [node, setNode] = useState(null)
  // 初始值按视口宽度估算，尽量减少二次请求
  const [cols, setCols] = useState(() => {
    const w = typeof window !== 'undefined' ? window.innerWidth - 32 : 1200
    return Math.max(2, Math.floor((w + gap) / (minCardWidth + gap)))
  })
  const ref = useCallback(n => setNode(n), [])

  useEffect(() => {
    if (!node) return
    const calc = (w) => Math.max(2, Math.floor((w + gap) / (minCardWidth + gap)))
    setCols(calc(node.clientWidth))
    const ro = new ResizeObserver(entries => {
      setCols(calc(entries[0].contentRect.width))
    })
    ro.observe(node)
    return () => ro.disconnect()
  }, [node, minCardWidth, gap])

  return [ref, cols]
}
