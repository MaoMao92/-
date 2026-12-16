const express = require('express');
const pool = require('../config/db');
const { auth, adminAuth } = require('../middleware/auth');

const router = express.Router();

// 获取分类列表
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM categories WHERE is_show=1 ORDER BY sort_order ASC, id ASC'
    );
    res.json({ code: 200, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 获取所有分类（含隐藏，后台用）
router.get('/all', auth, adminAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM categories ORDER BY sort_order ASC, id ASC'
    );
    res.json({ code: 200, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 创建分类
router.post('/', auth, adminAuth, async (req, res) => {
  try {
    const { name, slug, icon, sort_order, is_show } = req.body;
    if (!name || !slug) {
      return res.status(400).json({ code: 400, message: '分类名称和别名不能为空' });
    }
    await pool.query(
      'INSERT INTO categories (name, slug, icon, sort_order, is_show) VALUES (?, ?, ?, ?, ?)',
      [name, slug, icon || null, sort_order || 0, is_show ?? 1]
    );
    res.json({ code: 200, message: '创建成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 更新分类
router.put('/:id', auth, adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, slug, icon, sort_order, is_show } = req.body;
    await pool.query(
      'UPDATE categories SET name=?, slug=?, icon=?, sort_order=?, is_show=? WHERE id=?',
      [name, slug, icon || null, sort_order || 0, is_show ?? 1, id]
    );
    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 删除分类
router.delete('/:id', auth, adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM categories WHERE id=?', [id]);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

module.exports = router;
