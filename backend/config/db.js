/**
 * sql.js 适配层 —— 模拟 mysql2/promise 的 API
 * 提供 query(sql, params) 返回 [rows] 格式
 *
 * ⚠️ 单进程内存模型：sql.js 是内存数据库，所有操作在内存中执行，
 *    save() 将内存数据写回磁盘文件。多进程需要重启加载最新磁盘状态。
 */
const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

let db = null;
let dbReady = null;
let batchMode = false; // 批量模式：挂起自动 save，用于大批量导入

/** 开启批量模式（大批量写入时用，结束后必须调 endBatch） */
function beginBatch() { batchMode = true; }

/** 结束批量模式并一次性落盘 */
function endBatch() { batchMode = false; save(); }

// 数据库文件路径
const DB_PATH = path.join(__dirname, '..', 'data.db');

/** 初始化数据库（单例） */
function init() {
  if (dbReady) return dbReady;

  dbReady = (async () => {
    const SQL = await initSqlJs();
    
    // 如果数据库文件存在则加载，否则创建新的
    if (fs.existsSync(DB_PATH)) {
      const data = fs.readFileSync(DB_PATH);
      db = new SQL.Database(data);
      console.log(`✓ SQLite 数据库就绪（从文件加载）: ${DB_PATH}`);
    } else {
      db = new SQL.Database();
      console.log(`✓ SQLite 数据库就绪（新建）: ${DB_PATH}`);
    }
    
    return db;
  })();

  return dbReady;
}

/** 持久化数据库到文件 */
function save() {
  if (!db) return;
  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

/**
 * 执行 SQL（兼容 mysql2/promise 的 query 接口）
 * @param {string} sql - SQL 语句
 * @param {Array} params - 参数数组
 * @returns {Promise<[Array, any]>} - [rows, fields]
 */
async function query(sql, params = []) {
  await init();
  
  // 用 db.run 执行写入语句，db.exec 执行查询
  const sqlTrimmed = sql.trim();
  const sqlUpper = sqlTrimmed.toUpperCase();
  
  let result;
  
  if (sqlUpper.startsWith('SELECT') || sqlUpper.startsWith('PRAGMA')) {
    // 查询语句
    if (params && params.length > 0) {
      result = db.exec(sqlTrimmed, params);
    } else {
      result = db.exec(sqlTrimmed);
    }
    
    // 转换为 mysql2 格式 [rows, fields]
    const rows = [];
    if (result && result.length > 0) {
      const columns = result[0].columns;
      const values = result[0].values;
      values.forEach(row => {
        const obj = {};
        columns.forEach((col, i) => { obj[col] = row[i]; });
        rows.push(obj);
      });
    }
    return [rows, null];
    
  } else if (sqlUpper.startsWith('INSERT') || sqlUpper.startsWith('UPDATE') || sqlUpper.startsWith('DELETE') || sqlUpper.startsWith('CREATE') || sqlUpper.startsWith('DROP') || sqlUpper.startsWith('ALTER')) {
    // 写入/DDL 语句 - 使用 db.run
    if (params && params.length > 0) {
      db.run(sqlTrimmed, params);
    } else {
      db.run(sqlTrimmed);
    }
    
    if (!batchMode) save();
    
    if (sqlUpper.startsWith('INSERT')) {
      // 获取最后插入的 ID
      const idResult = db.exec('SELECT last_insert_rowid() as id');
      const insertId = idResult && idResult.length > 0 ? idResult[0].values[0][0] : 0;
      return [{ insertId, affectedRows: 1 }, null];
    }
    return [{ affectedRows: db.getRowsModified() }, null];
    
  } else {
    // 其他语句，用 db.exec
    db.exec(sqlTrimmed);
    save();
    return [{ affectedRows: db.getRowsModified() }, null];
  }
}

/** 执行多条 SQL（用于初始化脚本） */
async function exec(sql) {
  await init();
  db.run(sql);
  save();
}

/** 关闭数据库 */
function close() {
  if (db) {
    db.close();
    db = null;
    dbReady = null;
  }
}

// 启动时初始化一次
init();

module.exports = { query, exec, close, init, beginBatch, endBatch };
