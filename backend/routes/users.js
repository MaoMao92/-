const express = require('express');
const pool = require('../config/db');
const { auth, adminAuth } = require('../middleware/auth');

const router = express.Router();

// 获取用户列表（后台）
router.get('/', auth, adminAuth, async (req, res) => {
  try {
    const { page = 1, pageSize = 20, keyword, role } = req.query;
    const offset = (page - 1) * pageSize;

    let where = 'WHERE 1=1';
    const params = [];

    if (keyword) {
      where += ' AND (username LIKE ? OR email LIKE ? OR phone LIKE ?)';
      params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }
    if (role) {
      where += ' AND role=?';
      params.push(role);
    }

    const [rows] = await pool.query(
      `SELECT id, username, email, phone, avatar, coins, role, status, created_at FROM users ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, Number(pageSize), offset]
    );
    const [countResult] = await pool.query(`SELECT COUNT(*) as total FROM users ${where}`, params);

    res.json({
      code: 200,
      data: { list: rows, total: countResult[0].total, page: Number(page), pageSize: Number(pageSize) }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 获取用户详情（后台：基本信息 + 会员 + 统计 + 最近订单/下载）
router.get('/:id/detail', auth, adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const [users] = await pool.query(
      'SELECT id, username, email, phone, avatar, coins, role, status, created_at FROM users WHERE id=?',
      [id]
    );
    if (users.length === 0) {
      return res.status(404).json({ code: 404, message: '用户不存在' });
    }
    const user = users[0];

    const [memberships] = await pool.query('SELECT * FROM user_memberships WHERE user_id=?', [id]);
    const membership = memberships[0] || null;

    const [orderStats] = await pool.query(
      "SELECT COUNT(*) as total, COALESCE(SUM(CASE WHEN status='paid' THEN amount ELSE 0 END),0) as paid_amount FROM membership_orders WHERE user_id=?",
      [id]
    );
    const [downloadStats] = await pool.query(
      'SELECT COUNT(*) as total FROM download_logs WHERE user_id=?', [id]
    );
    const [recentOrders] = await pool.query(
      'SELECT * FROM membership_orders WHERE user_id=? ORDER BY created_at DESC LIMIT 5', [id]
    );
    const [recentDownloads] = await pool.query(
      `SELECT dl.*, g.title, g.slug FROM download_logs dl LEFT JOIN games g ON dl.game_id=g.id
       WHERE dl.user_id=? ORDER BY dl.created_at DESC LIMIT 5`, [id]
    );

    res.json({
      code: 200,
      data: {
        user,
        membership,
        stats: {
          orderCount: orderStats[0].total,
          paidAmount: orderStats[0].paid_amount,
          downloadCount: downloadStats[0].total,
        },
        recentOrders,
        recentDownloads,
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 更新用户状态
router.put('/:id/status', auth, adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    await pool.query('UPDATE users SET status=? WHERE id=?', [status, id]);
    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 修改用户象币
router.put('/:id/coins', auth, adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { coins } = req.body;
    await pool.query('UPDATE users SET coins=? WHERE id=?', [coins, id]);
    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 修改用户角色
router.put('/:id/role', auth, adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;
    await pool.query('UPDATE users SET role=? WHERE id=?', [role, id]);
    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 删除用户
router.delete('/:id', auth, adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    if (id == req.user.id) {
      return res.status(400).json({ code: 400, message: '不能删除自己' });
    }
    await pool.query('DELETE FROM users WHERE id=?', [id]);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 获取下载记录
router.get('/downloads', auth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT dl.*, g.title, g.cover_image, g.slug FROM download_logs dl 
       LEFT JOIN games g ON dl.game_id=g.id 
       WHERE dl.user_id=? ORDER BY dl.created_at DESC LIMIT 50`,
      [req.user.id]
    );
    res.json({ code: 200, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

module.exports = router;
