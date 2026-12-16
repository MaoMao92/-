#!/bin/bash
# 游戏资源站 — 一键启动脚本（开发模式）
# macOS/Linux: chmod +x dev.sh && ./dev.sh

echo ""
echo "🎮 游戏资源站 — 开发服务器启动中..."
echo ""

# 启动后端（后台运行，日志输出到 backend.log）
echo "📦 启动后端 API..."
cd backend && node server.js > ../backend.log 2>&1 &
BACKEND_PID=$!
cd ..
sleep 2

# 启动前端（后台运行，日志输出到 frontend.log）
echo "🎨 启动前端 Vite..."
cd frontend && npm run dev > ../frontend.log 2>&1 &
FRONTEND_PID=$!
cd ..
sleep 2

echo ""
echo "✅ 全部启动完成！"
echo ""
echo "   前端页面:   http://localhost:5173"
echo "   后端 API:   http://localhost:3000/api/health"
echo "   后台管理:   http://localhost:5173/admin/login"
echo ""
echo "   后端 PID: $BACKEND_PID  日志: backend.log"
echo "   前端 PID: $FRONTEND_PID  日志: frontend.log"
echo ""
echo "   停止服务: kill $BACKEND_PID $FRONTEND_PID"
echo ""
