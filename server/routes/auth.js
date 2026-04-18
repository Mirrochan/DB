const router = require('express').Router();
const db = require('../config/db');
const crypto = require('crypto');

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const [rows] = await db.query('SELECT * FROM users WHERE email=? AND is_active=TRUE', [email]);
    if (!rows.length) return res.status(401).json({ error: 'Невірний email або пароль' });
    const user = rows[0];
    // Demo: accept "password123" for all users
    if (password !== 'password123') {
      return res.status(401).json({ error: 'Невірний пароль (демо: password123)' });
    }
    const [companies] = await db.query(
      `SELECT c.*, cu.role_in_company FROM companies c
       JOIN company_users cu ON cu.company_id=c.id WHERE cu.user_id=? AND cu.is_active=TRUE`, [user.id]);
    req.session.user = {
      id: user.id, firstName: user.first_name, lastName: user.last_name,
      email: user.email, role: user.role,
      companies, currentCompanyId: companies[0]?.id || null
    };
    res.json({ user: req.session.user });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/switch-company', (req, res) => {
  if (!req.session.user) return res.status(401).json({ error: 'Не авторизовано' });
  req.session.user.currentCompanyId = req.body.companyId;
  res.json({ ok: true });
});

router.get('/me', (req, res) => {
  if (!req.session.user) return res.status(401).json({ error: 'Не авторизовано' });
  res.json({ user: req.session.user });
});

router.post('/register', async (req, res) => {
  try {
    const { firstName, lastName, email, password, companyName } = req.body;
    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({ error: 'Заповніть всі обов\'язкові поля' });
    }
    const [exists] = await db.query('SELECT id FROM users WHERE email=?', [email]);
    if (exists.length) return res.status(409).json({ error: 'Цей email вже зареєстровано' });

    const userId = crypto.randomUUID();
    await db.query(
      'INSERT INTO users (id, first_name, last_name, email, password_hash, role, is_active) VALUES (?,?,?,?,?,?,TRUE)',
      [userId, firstName, lastName, email, password, 'Owner']
    );

    let companyId = null;
    if (companyName) {
      companyId = crypto.randomUUID();
      await db.query(
        'INSERT INTO companies (id, name) VALUES (?,?)',
        [companyId, companyName]
      );
      await db.query(
        'INSERT INTO company_users (id, company_id, user_id, role_in_company, is_active) VALUES (?,?,?,?,TRUE)',
        [crypto.randomUUID(), companyId, userId, 'Owner']
      );
    }

    const [companies] = await db.query(
      `SELECT c.*, cu.role_in_company FROM companies c
       JOIN company_users cu ON cu.company_id=c.id WHERE cu.user_id=? AND cu.is_active=TRUE`, [userId]
    );
    req.session.user = {
      id: userId, firstName, lastName, email, role: 'Owner',
      companies, currentCompanyId: companyId
    };
    res.json({ user: req.session.user });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/logout', (req, res) => { req.session.destroy(); res.json({ ok: true }); });

module.exports = router;
