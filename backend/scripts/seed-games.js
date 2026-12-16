/**
 * 插入测试游戏数据脚本
 * 运行: node scripts/seed-games.js
 */
const db = require('../config/db');

async function seed() {
  try {
    console.log('🎮 开始插入测试游戏数据...\n');

    // 先清空旧数据（可选，注释掉则只追加）
    // await db.query('DELETE FROM games');
    // console.log('已清空旧游戏数据');

    // 检查是否已有数据
    const [count] = await db.query('SELECT COUNT(*) as count FROM games');
    if (count[0].count > 0) {
      console.log(`⚠️  清空旧游戏数据重新插入...`);
      await db.query('DELETE FROM games');
    }

    // 占位图片（placehold.co 支持跨域，不会被 ORB 阻止）
    const img = (slug, w = 600) => `https://placehold.co/${w}x400/1a1a2e/ff6b35?text=${encodeURIComponent(slug)}`;
    const img800 = (slug) => img(slug, 800);

    const games = [
      {
        title: '赛博朋克 2077',
        slug: 'cyberpunk-2077',
        cover_image: img('Cyberpunk'),
        images: JSON.stringify([img800('Cyberpunk')]),
        description: '在未来的夜之城，扮演雇佣佣兵 V，追求不朽的独特植入体。',
        version: '2.1.2',
        size: '72GB',
        language: '简体中文/英文',
        category_ids: JSON.stringify([2]), // 动作冒险
        is_hot: 1,
        is_free: 0,
        is_online: 0,
        is_limited: 1,  // 限定资源
        price: 50,
        download_urls: JSON.stringify([
          { name: '百度网盘', url: 'https://pan.baidu.com/s/example1' },
          { name: '阿里云盘', url: 'https://www.aliyundrive.com/s/example1' }
        ]),
        status: 1
      },
      {
        title: '艾尔登法环',
        slug: 'elden-ring',
        cover_image: 'https://images.unsplash.com/photo-1552820728-8b83bb6b773f?w=600',
        images: JSON.stringify(['https://images.unsplash.com/photo-1552820728-8b83bb6b773f?w=800']),
        description: '由宫崎英高与乔治·R·R·马丁联手打造的开放世界魂类游戏。',
        version: '1.10.0',
        size: '58GB',
        language: '简体中文',
        category_ids: JSON.stringify([1, 2]), // 角色扮演 + 动作冒险
        is_hot: 1,
        is_free: 0,
        is_online: 1,  // 联机
        is_limited: 0,
        price: 0,
        download_urls: JSON.stringify([
          { name: '百度网盘', url: 'https://pan.baidu.com/s/example2' },
          { name: '夸克网盘', url: 'https://pan.quark.cn/s/example2' }
        ]),
        status: 1
      },
      {
        title: '星露谷物语',
        slug: 'stardew-valley',
        cover_image: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=600',
        images: JSON.stringify(['https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800']),
        description: '继承爷爷的农场，开始你的乡村生活。',
        version: '1.6',
        size: '512MB',
        language: '简体中文/英文',
        category_ids: JSON.stringify([7]), // 模拟经营
        is_hot: 0,
        is_free: 1,  // 免费
        is_online: 1,
        is_limited: 0,
        price: 0,
        download_urls: JSON.stringify([
          { name: '百度网盘', url: 'https://pan.baidu.com/s/example3' },
          { name: '直接下载', url: 'https://download.example.com/stardew.exe' }
        ]),
        status: 1
      },
      {
        title: 'GTA V 侠盗猎车手5',
        slug: 'gta-v',
        cover_image: 'https://images.unsplash.com/photo-1493711662062-fa541adb3fc8?w=600',
        images: JSON.stringify(['https://images.unsplash.com/photo-1493711662062-fa541adb3fc8?w=800']),
        description: '在洛圣都体验最疯狂的犯罪冒险。',
        version: '1.0.309.2',
        size: '110GB',
        language: '简体中文',
        category_ids: JSON.stringify([2, 5]), // 动作冒险 + 枪战射击
        is_hot: 1,
        is_free: 0,
        is_online: 1,
        is_limited: 0,
        price: 0,
        download_urls: JSON.stringify([
          { name: '百度网盘', url: 'https://pan.baidu.com/s/example4' }
        ]),
        status: 1
      },
      {
        title: '全面战争：三国',
        slug: 'total-war-three-kingdoms',
        cover_image: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=600',
        images: JSON.stringify(['https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=800']),
        description: '在三国乱世中建立你的帝国。',
        version: '1.5.3',
        size: '45GB',
        language: '简体中文',
        category_ids: JSON.stringify([3]), // 策略战略
        is_hot: 0,
        is_free: 0,
        is_online: 1,
        is_limited: 0,
        price: 0,
        download_urls: JSON.stringify([
          { name: '百度网盘', url: 'https://pan.baidu.com/s/example5' },
          { name: '迅雷云盘', url: 'https://pan.xunlei.com/s/example5' }
        ]),
        status: 1
      },
      {
        title: '俄罗斯方块效应：连接',
        slug: 'tetris-effect-connected',
        cover_image: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=600',
        images: JSON.stringify(['https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800']),
        description: '经典俄罗斯方块的梦幻进化版，支持多人联机。',
        version: '2.0',
        size: '3.2GB',
        language: '简体中文/英文',
        category_ids: JSON.stringify([10]), // 休闲益智
        is_hot: 0,
        is_free: 1,
        is_online: 1,
        is_limited: 0,
        price: 0,
        download_urls: JSON.stringify([
          { name: '直接下载', url: 'https://download.example.com/tetris.exe' }
        ]),
        status: 1
      },
      {
        title: '怪物猎人：世界',
        slug: 'monster-hunter-world',
        cover_image: 'https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=600',
        images: JSON.stringify(['https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=800']),
        description: '与最多 4 位猎人组队，挑战巨兽。',
        version: '15.21.00',
        size: '82GB',
        language: '简体中文',
        category_ids: JSON.stringify([2, 1]), // 动作冒险 + 角色扮演
        is_hot: 1,
        is_free: 0,
        is_online: 1,
        is_limited: 1,  // 限定资源
        price: 40,
        download_urls: JSON.stringify([
          { name: '百度网盘', url: 'https://pan.baidu.com/s/example7' },
          { name: '阿里云盘', url: 'https://www.aliyundrive.com/s/example7' }
        ]),
        status: 1
      },
      {
        title: 'FIFA 24 足球',
        slug: 'fifa-24',
        cover_image: 'https://images.unsplash.com/photo-1551958219-acbc608c6377?w=600',
        images: JSON.stringify(['https://images.unsplash.com/photo-1551958219-acbc608c6377?w=800']),
        description: '最新足球游戏，真实球场体验。',
        version: '1.18',
        size: '70GB',
        language: '简体中文/英文',
        category_ids: JSON.stringify([4]), // 竞速体育
        is_hot: 0,
        is_free: 0,
        is_online: 1,
        is_limited: 0,
        price: 0,
        download_urls: JSON.stringify([
          { name: '百度网盘', url: 'https://pan.baidu.com/s/example8' }
        ]),
        status: 1
      },
      {
        title: '古墓丽影：暗影',
        slug: 'shadow-of-the-tomb-raider',
        cover_image: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=600',
        images: JSON.stringify(['https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800']),
        description: '跟随劳拉探索古老文明的秘密。',
        version: '1.0.515',
        size: '35GB',
        language: '简体中文',
        category_ids: JSON.stringify([2, 9]), // 动作冒险 + 冒险解谜
        is_hot: 0,
        is_free: 1,
        is_online: 0,
        is_limited: 0,
        price: 0,
        download_urls: JSON.stringify([
          { name: '百度网盘', url: 'https://pan.baidu.com/s/example9' },
          { name: '夸克网盘', url: 'https://pan.quark.cn/s/example9' }
        ]),
        status: 1
      },
      {
        title: '生化危机 4 重制版',
        slug: 'resident-evil-4-remake',
        cover_image: 'https://images.unsplash.com/photo-1626454038380-c50eb11ab480?w=600',
        images: JSON.stringify(['https://images.unsplash.com/photo-1626454038380-c50eb11ab480?w=800']),
        description: '经典恐怖游戏重制，画面全面升级。',
        version: '1.0.4',
        size: '68GB',
        language: '简体中文',
        category_ids: JSON.stringify([8, 2]), // 恐怖丧尸 + 动作冒险
        is_hot: 1,
        is_free: 0,
        is_online: 0,
        is_limited: 0,
        price: 0,
        download_urls: JSON.stringify([
          { name: '百度网盘', url: 'https://pan.baidu.com/s/example10' },
          { name: '阿里云盘', url: 'https://www.aliyundrive.com/s/example10' }
        ]),
        status: 1
      }
    ];

    for (const g of games) {
      await db.query(
        `INSERT INTO games (title, slug, cover_image, images, description, version, size, language, category_ids, is_hot, is_free, is_online, is_limited, price, download_urls, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          g.title, g.slug, g.cover_image, g.images, g.description, g.version, g.size, g.language,
          g.category_ids, g.is_hot, g.is_free, g.is_online, g.is_limited, g.price, g.download_urls, g.status
        ]
      );
      console.log(`  ✓ ${g.title} [${g.is_free ? '免费' : g.is_limited ? '限定' : '会员'}] ${g.is_hot ? '🔥热门' : ''}${g.is_online ? '🎮联机' : ''}`);
    }

    console.log(`\n🎉 成功插入 ${games.length} 条测试游戏数据！`);
    console.log('现在可以在前端首页看到三大专区的卡片了。');

  } catch (err) {
    console.error('❌ 插入失败:', err.message);
    console.error(err.stack);
    process.exit(1);
  }
}

seed();
