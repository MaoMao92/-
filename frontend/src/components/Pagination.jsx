/**
 * 窗口式分页组件：上一页 / 1 … 当前±2 … 末页 / 下一页
 * <Pagination page={page} total={total} pageSize={15} onChange={setPage} />
 */
export default function Pagination({ page, total, pageSize = 15, onChange }) {
  const totalPages = Math.ceil(total / pageSize)
  if (totalPages <= 1) return null

  const pages = []
  const win = 2
  const start = Math.max(1, page - win)
  const end = Math.min(totalPages, page + win)
  if (start > 1) pages.push(1)
  if (start > 2) pages.push('…')
  for (let p = start; p <= end; p++) pages.push(p)
  if (end < totalPages - 1) pages.push('…')
  if (end < totalPages) pages.push(totalPages)

  const btn = (p, label, disabled, active, key) => (
    <button
      key={key}
      disabled={disabled}
      onClick={() => !disabled && onChange(p)}
      className={`px-3 py-1 rounded text-sm ${
        active ? 'bg-primary text-white'
        : disabled ? 'bg-dark border border-gray-800 text-gray-700 cursor-not-allowed'
        : 'bg-dark border border-gray-700 text-gray-400 hover:border-gray-600'}`}
    >
      {label}
    </button>
  )

  return (
    <div className="flex items-center justify-center gap-2 mt-4 flex-wrap">
      <span className="text-xs text-gray-500 mr-2">共 {total} 条 / {totalPages} 页</span>
      {btn(page - 1, '‹ 上一页', page === 1, false, 'prev')}
      {pages.map((p, i) => p === '…'
        ? <span key={'e' + i} className="text-gray-600 px-1">…</span>
        : btn(p, p, false, p === page, 'p' + p)
      )}
      {btn(page + 1, '下一页 ›', page === totalPages, false, 'next')}
    </div>
  )
}
