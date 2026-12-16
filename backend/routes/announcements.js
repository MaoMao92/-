const express = require('express');
const pool = require('../config/db');
const { auth, adminAuth } = require('../middleware/auth');

const router = express.Router();

// 前台获取公告
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM announcements WHERE is_show=1 ORDER BY created_at DESC LIMIT 10'
    );
    res.json({ code: 200, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 后台获取所有公告
router.get('/all', auth, adminAuth, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM announcements ORDER BY created_at DESC');
    res.json({ code: 200, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 创建公告
router.post('/', auth, adminAuth, async (req, res) => {
  try {
    const { title, content, is_show } = req.body;
    if (!title) {
      return res.status(400).json({ code: 400, message: '标题不能为空' });
    }
    await pool.query(
      'INSERT INTO announcements (title, content, is_show) VALUES (?, ?, ?)',
      [title, content || '', is_show ?? 1]
    );
    res.json({ code: 200, message: '创建成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 更新公告
router.put('/:id', auth, adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content, is_show } = req.body;
    await pool.query(
      'UPDATE announcements SET title=?, content=?, is_show=? WHERE id=?',
      [title, content || '', is_show ?? 1, id]
    );
    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 删除公告
router.delete('/:id', auth, adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM announcements WHERE id=?', [id]);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

module.exports = router;
