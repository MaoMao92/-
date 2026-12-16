const express = require('express');
const pool = require('../config/db');
const { auth, adminAuth } = require('../middleware/auth');

const router = express.Router();

// 前台获取FAQ
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM faqs WHERE is_show=1 ORDER BY sort_order ASC, id ASC'
    );
    res.json({ code: 200, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 后台获取所有FAQ
router.get('/all', auth, adminAuth, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM faqs ORDER BY sort_order ASC, id ASC');
    res.json({ code: 200, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 创建FAQ
router.post('/', auth, adminAuth, async (req, res) => {
  try {
    const { question, answer, sort_order, is_show } = req.body;
    if (!question) {
      return res.status(400).json({ code: 400, message: '问题不能为空' });
    }
    await pool.query(
      'INSERT INTO faqs (question, answer, sort_order, is_show) VALUES (?, ?, ?, ?)',
      [question, answer || '', sort_order || 0, is_show ?? 1]
    );
    res.json({ code: 200, message: '创建成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 更新FAQ
router.put('/:id', auth, adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { question, answer, sort_order, is_show } = req.body;
    await pool.query(
      'UPDATE faqs SET question=?, answer=?, sort_order=?, is_show=? WHERE id=?',
      [question, answer || '', sort_order || 0, is_show ?? 1, id]
    );
    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 删除FAQ
router.delete('/:id', auth, adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM faqs WHERE id=?', [id]);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

module.exports = router;
