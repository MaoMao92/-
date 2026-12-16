/**
 * SQLite 数据库初始化脚本
 * 运行: node scripts/init-db.js
 */
const db = require('../config/db');
const bcrypt = require('bcryptjs');

async function initDb() {
  try {
    console.log('🔧 开始初始化 SQLite 数据库...\n');

    // 分类表
    await db.exec(`
      CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        icon TEXT,
        sort_order INTEGER DEFAULT 0,
        is_show INTEGER DEFAULT 1,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ categories 表已就绪');

    // 游戏表（注意 category_ids 存 JSON 字符串）
    await db.exec(`
      CREATE TABLE IF NOT EXISTS games (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        cover_image TEXT,
        images TEXT,
        description TEXT,
        content TEXT,
        version TEXT,
        size TEXT,
        language TEXT DEFAULT '简体中文',
        category_ids TEXT,
        is_hot INTEGER DEFAULT 0,
        is_free INTEGER DEFAULT 0,
        is_online INTEGER DEFAULT 0,
        is_limited INTEGER DEFAULT 0,
        price REAL DEFAULT 0.00,
        download_urls TEXT,
        download_count INTEGER DEFAULT 0,
        view_count INTEGER DEFAULT 0,
        status INTEGER DEFAULT 1,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ games 表已就绪');

    // 用户表
    await db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        email TEXT,
        phone TEXT,
        password TEXT NOT NULL,
        avatar TEXT,
        coins REAL DEFAULT 0.00,
        role TEXT DEFAULT 'user',
        status INTEGER DEFAULT 1,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ users 表已就绪');

    // 会员订单表
    await db.exec(`
      CREATE TABLE IF NOT EXISTS membership_orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        membership_type TEXT NOT NULL,
        amount REAL NOT NULL,
        status TEXT DEFAULT 'pending',
        paid_at TEXT,
        expires_at TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ membership_orders 表已就绪');

    // 用户会员表
    await db.exec(`
      CREATE TABLE IF NOT EXISTS user_memberships (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL UNIQUE,
        membership_type TEXT NOT NULL,
        starts_at TEXT DEFAULT CURRENT_TIMESTAMP,
        expires_at TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ user_memberships 表已就绪');

    // 下载记录表
    await db.exec(`
      CREATE TABLE IF NOT EXISTS download_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        game_id INTEGER NOT NULL,
        download_url TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ download_logs 表已就绪');

    // 系统配置表
    await db.exec(`
      CREATE TABLE IF NOT EXISTS site_config (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        config_key TEXT NOT NULL UNIQUE,
        config_value TEXT,
        description TEXT,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ site_config 表已就绪');

    // FAQ 表
    await db.exec(`
      CREATE TABLE IF NOT EXISTS faqs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        question TEXT NOT NULL,
        answer TEXT,
        sort_order INTEGER DEFAULT 0,
        is_show INTEGER DEFAULT 1,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ faqs 表已就绪');

    // 公告表
    await db.exec(`
      CREATE TABLE IF NOT EXISTS announcements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        content TEXT,
        is_show INTEGER DEFAULT 1,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ announcements 表已就绪');

    // ====== 插入默认数据 ======
    
    // 默认分类
    const [catCount] = await db.query('SELECT COUNT(*) as count FROM categories');
    if (catCount[0].count === 0) {
      const defaultCategories = [
        ['角色扮演', 'juesebanyan', 1],
        ['动作冒险', 'dzmx', 2],
        ['策略战略', 'celuezhanlue', 3],
        ['竞速体育', 'jingsutiyu', 4],
        ['枪战射击', 'qzsj', 5],
        ['格斗对打', 'geduidaida', 6],
        ['模拟经营', 'myjy', 7],
        ['恐怖丧尸', 'kbss', 8],
        ['冒险解谜', 'maoxianjiemi', 9],
        ['休闲益智', 'xxzy', 10]
      ];
      for (const [name, slug, sort] of defaultCategories) {
        await db.query('INSERT INTO categories (name, slug, sort_order) VALUES (?, ?, ?)', [name, slug, sort]);
      }
      console.log('✓ 默认分类已插入');
    }

    // 默认系统配置
    const [configCount] = await db.query('SELECT COUNT(*) as count FROM site_config');
    if (configCount[0].count === 0) {
      const defaultConfig = [
        ['site_name', '游戏资源站', '站点名称'],
        ['site_logo', '', '站点Logo'],
        ['site_description', '游戏资源下载站', '站点描述'],
        ['site_keywords', '单机游戏,游戏下载,游戏资源', '站点关键词'],
        ['icp', '', 'ICP备案号'],
        ['contact_qq', '', '联系QQ'],
        ['contact_wechat', '', '联系微信'],
        ['contact_email', '', '联系邮箱'],
        ['monthly_price', '28', '月卡价格'],
        ['yearly_price', '88', '年卡价格'],
        ['lifetime_price', '258', '终身会员价格'],
        ['sponsor_text', '本站为了让广大用户拥有一个清爽健康的平台，固不在论坛投放任何广告。', '赞助说明'],
        ['registration_open', '1', '开放注册 1是 0否']
      ];
      for (const [key, value, desc] of defaultConfig) {
        await db.query('INSERT INTO site_config (config_key, config_value, description) VALUES (?, ?, ?)', [key, value, desc]);
      }
      console.log('✓ 默认系统配置已插入');
    }

    // 默认管理员 admin / admin123
    const [adminCount] = await db.query("SELECT COUNT(*) as count FROM users WHERE role='admin'");
    if (adminCount[0].count === 0) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await db.query(
        "INSERT INTO users (username, password, role, status) VALUES (?, ?, 'admin', 1)",
        ['admin', hashedPassword]
      );
      console.log('✓ 默认管理员已创建 (admin / admin123)');
    }

    // 默认 FAQ
    const [faqCount] = await db.query('SELECT COUNT(*) as count FROM faqs');
    if (faqCount[0].count === 0) {
      const defaultFaqs = [
        ['如何下载游戏？', '注册并登录账号后，在游戏详情页点击下载按钮即可获取下载链接。部分游戏需要会员权限。', 1],
        ['会员有什么用？', '会员可以免费下载非限定游戏，限定资源享受折扣优惠。', 2],
        ['下载链接失效怎么办？', '如遇下载链接失效，请联系客服反馈，我们会尽快更新。', 3],
        ['游戏运行报错怎么办？', '请先检查是否安装了必要的运行库（如VC++运行库、DirectX等）。', 4]
      ];
      for (const [q, a, s] of defaultFaqs) {
        await db.query('INSERT INTO faqs (question, answer, sort_order) VALUES (?, ?, ?)', [q, a, s]);
      }
      console.log('✓ 默认 FAQ 已插入');
    }

    console.log('\n🎉 SQLite 数据库初始化完成！');
    console.log('默认管理员: admin / admin123');
    console.log('数据库文件:', require('path').join(__dirname, '..', 'data.db'));

  } catch (err) {
    console.error('❌ 数据库初始化失败:', err.message);
    console.error(err.stack);
    process.exit(1);
  }
}

initDb();
