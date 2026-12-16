const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { auth } = require('../middleware/auth');

const router = express.Router();

// ======== 简易 IP 速率限制器（内存模式，适合单机） ========
const loginAttempts = new Map(); // ip -> { count, resetTime }
const MAX_ATTEMPTS_PER_MIN = 5;

function rateLimitLogin(req, res, next) {
  const ip = req.ip || req.connection?.remoteAddress || 'unknown';
  const now = Date.now();
  const record = loginAttempts.get(ip);
  
  // 清理过期记录
  if (record && record.resetTime < now) {
    loginAttempts.delete(ip);
  }
  
  const freshRecord = loginAttempts.get(ip);
  if (freshRecord && freshRecord.count >= MAX_ATTEMPTS_PER_MIN) {
    const waitSec = Math.ceil((freshRecord.resetTime - now) / 1000);
    return res.status(429).json({ 
      code: 429, 
      message: `尝试次数过多，请 ${waitSec} 秒后再试` 
    });
  }
  
  // 增加计数
  const targetRecord = loginAttempts.get(ip) || { count: 0, resetTime: now + 60000 };
  targetRecord.count++;
  loginAttempts.set(ip, targetRecord);
  
  next();
}

// 注册
router.post('/register', async (req, res) => {
  try {
    const { username, password, email, phone } = req.body;
    if (!username || !password) {
      return res.status(400).json({ code: 400, message: '用户名和密码不能为空' });
    }
    if (username.length < 3 || username.length > 20) {
      return res.status(400).json({ code: 400, message: '用户名长度需在3-20个字符之间' });
    }
    if (password.length < 6) {
      return res.status(400).json({ code: 400, message: '密码长度不能少于6位' });
    }

    // 检查是否开放注册
    const [config] = await pool.query("SELECT config_value FROM site_config WHERE config_key='registration_open'");
    if (config.length > 0 && config[0].config_value === '0') {
      return res.status(400).json({ code: 400, message: '暂未开放注册' });
    }

    const [existing] = await pool.query('SELECT id FROM users WHERE username=?', [username]);
    if (existing.length > 0) {
      return res.status(400).json({ code: 400, message: '用户名已存在' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await pool.query(
      'INSERT INTO users (username, password, email, phone) VALUES (?, ?, ?, ?)',
      [username, hashedPassword, email || null, phone || null]
    );

    res.json({ code: 200, message: '注册成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 登录（加暴力破解防护）
router.post('/login', rateLimitLogin, async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ code: 400, message: '用户名和密码不能为空' });
    }

    const [users] = await pool.query('SELECT * FROM users WHERE username=?', [username]);
    if (users.length === 0) {
      return res.status(400).json({ code: 400, message: '用户名或密码错误' });
    }

    const user = users[0];
    if (user.status === 0) {
      return res.status(400).json({ code: 400, message: '账号已被禁用' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ code: 400, message: '用户名或密码错误' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.json({
      code: 200,
      message: '登录成功',
      data: {
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          phone: user.phone,
          avatar: user.avatar,
          coins: user.coins,
          role: user.role
        }
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 获取当前用户信息
router.get('/profile', auth, async (req, res) => {
  try {
    const [users] = await pool.query(
      'SELECT id, username, email, phone, avatar, coins, role, status, created_at FROM users WHERE id=?',
      [req.user.id]
    );
    if (users.length === 0) {
      return res.status(404).json({ code: 404, message: '用户不存在' });
    }

    const user = users[0];

    // 查询会员信息
    const [memberships] = await pool.query(
      'SELECT * FROM user_memberships WHERE user_id=?',
      [req.user.id]
    );

    let membership = null;
    if (memberships.length > 0) {
      const m = memberships[0];
      const isActive = m.membership_type === 'lifetime' || (m.expires_at && new Date(m.expires_at) > new Date());
      membership = {
        type: m.membership_type,
        typeName: m.membership_type === 'monthly' ? '月卡会员' : m.membership_type === 'yearly' ? '年卡会员' : '终身会员',
        expiresAt: m.expires_at,
        isActive
      };
    }

    res.json({ code: 200, data: { ...user, membership } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 修改密码
router.put('/password', auth, async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) {
      return res.status(400).json({ code: 400, message: '请填写完整' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ code: 400, message: '新密码长度不能少于6位' });
    }

    const [users] = await pool.query('SELECT password FROM users WHERE id=?', [req.user.id]);
    const isMatch = await bcrypt.compare(oldPassword, users[0].password);
    if (!isMatch) {
      return res.status(400).json({ code: 400, message: '原密码错误' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE users SET password=? WHERE id=?', [hashedPassword, req.user.id]);

    res.json({ code: 200, message: '密码修改成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 修改个人信息
router.put('/profile', auth, async (req, res) => {
  try {
    const { email, phone, avatar } = req.body;
    await pool.query(
      'UPDATE users SET email=?, phone=?, avatar=? WHERE id=?',
      [email || null, phone || null, avatar || null, req.user.id]
    );
    res.json({ code: 200, message: '修改成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

module.exports = router;
