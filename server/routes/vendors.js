const router = require('express').Router();
const db = require('../config/db');
const { isAuth, hasRole } = require('../middleware/auth');
const crypto = require('crypto');

const canWrite = hasRole('Owner', 'Admin', 'Operator');

router.get('/', isAuth, async (req, res) => {
  const cid = req.session.user.currentCompanyId;
  const [rows] = await db.query(`SELECT v.*, COALESCE(SUM(t.amount),0) AS totalSpent, COUNT(t.id) AS txCount
    FROM vendors v LEFT JOIN transactions t ON t.vendor_id=v.id AND t.type='Expense' AND t.status='Completed'
    WHERE v.company_id=? GROUP BY v.id ORDER BY v.vendor_name`, [cid]);
  res.json(rows);
});

router.post('/', isAuth, canWrite, async (req, res) => {
  try {
    const cid = req.session.user.currentCompanyId;
    const { vendor_name, vendor_code, email, phone } = req.body;
    const id = crypto.randomUUID();
    await db.query('INSERT INTO vendors (id,company_id,vendor_name,vendor_code,email,phone) VALUES (?,?,?,?,?,?)',
      [id, cid, vendor_name, vendor_code||null, email||null, phone||null]);
    res.json({ id });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.put('/:id', isAuth, canWrite, async (req, res) => {
  try {
    const { vendor_name, vendor_code, email, phone, is_active } = req.body;
    await db.query('UPDATE vendors SET vendor_name=?,vendor_code=?,email=?,phone=?,is_active=? WHERE id=?',
      [vendor_name, vendor_code, email, phone, is_active ? 1 : 0, req.params.id]);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.delete('/:id', isAuth, canWrite, async (req, res) => {
  try { await db.query('DELETE FROM vendors WHERE id=?', [req.params.id]); res.json({ ok: true }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
