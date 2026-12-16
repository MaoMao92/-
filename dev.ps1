# 游戏资源站 — 一键启动脚本（开发模式）
# 同时启动后端 API :3000 + 前端 Vite :5173
# Windows PowerShell 下运行: .\dev.ps1

Write-Host "`n🎮 游戏资源站 — 开发服务器启动中...`n" -ForegroundColor Cyan

# 启动后端（后台运行）
Write-Host "📦 启动后端 API..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd backend; node server.js" -PassThru | Out-Null
Start-Sleep -Seconds 2

# 启动前端（后台运行）
Write-Host "🎨 启动前端 Vite..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd frontend; npm run dev" -PassThru | Out-Null

Start-Sleep -Seconds 1

Write-Host ""
Write-Host "✅ 全部启动完成！" -ForegroundColor Green
Write-Host ""
Write-Host "   前端页面:   http://localhost:5173"
Write-Host "   后端 API:   http://localhost:3000/api/health"
Write-Host "   后台管理:   http://localhost:5173/admin/login"
Write-Host ""
Write-Host "   默认管理员: admin / admin123"
Write-Host ""
Write-Host "按 Ctrl+C 关闭此窗口。前后端在独立窗口运行，手动关闭即可。" -ForegroundColor Gray
Write-Host ""
