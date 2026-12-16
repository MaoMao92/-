/**
 * CLI：node scripts/import-games.js <excel路径>
 * 批量导入游戏（需先停止后端服务进程，避免 sql.js 多进程写库冲突）
 */
const path = require('path');
const { importGamesFromExcel } = require('./import-lib');
const pool = require('../config/db');

(async () => {
  const file = process.argv[2];
  if (!file) {
    console.error('用法: node scripts/import-games.js <excel路径>');
    process.exit(1);
  }
  console.log(`📥 开始导入: ${file}`);
  const t0 = Date.now();
  const result = await importGamesFromExcel(path.resolve(file));
  const sec = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`\n🎉 导入完成（耗时 ${sec}s）`);
  console.log(`   总行数: ${result.total}`);
  console.log(`   成功导入: ${result.imported}（NS ${result.nsCount} / PC ${result.pcCount}）`);
  console.log(`   跳过(重复/无链接): ${result.skipped}`);
  console.log(`   失败: ${result.errors}`);
  pool.close();
  process.exit(0);
})().catch(e => {
  console.error('❌ 导入失败:', e);
  process.exit(1);
});
