const router = require('express').Router();
const db = require('../config/db');
const { isAuth, hasRole } = require('../middleware/auth');
const crypto = require('crypto');

const canWrite = hasRole('Owner', 'Admin', 'Operator');

router.get('/', isAuth, async (req, res) => {
  try {
    const cid = req.session.user.currentCompanyId;
    const { type, status, category, dateFrom, dateTo, search } = req.query;
    const limit = Math.min(parseInt(req.query.limit) || 15, 100);
    const offset = parseInt(req.query.offset) || 0;

    let where = 'WHERE t.company_id=?';
    const params = [cid];
    if (type) { where += ' AND t.type=?'; params.push(type); }
    if (status) { where += ' AND t.status=?'; params.push(status); }
    if (category) { where += ' AND t.category LIKE ?'; params.push(`%${category}%`); }
    if (dateFrom) { where += ' AND t.date>=?'; params.push(dateFrom); }
    if (dateTo) { where += ' AND t.date<=?'; params.push(dateTo); }
    if (search) { where += ' AND (t.category LIKE ? OR t.description LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }

    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) AS total FROM transactions t ${where}`, params
    );
    const [rows] = await db.query(
      `SELECT t.*, p.project_name, v.vendor_name, CONCAT(u.first_name,' ',u.last_name) AS authorName
       FROM transactions t LEFT JOIN projects p ON p.id=t.project_id LEFT JOIN vendors v ON v.id=t.vendor_id
       LEFT JOIN users u ON u.id=t.created_by ${where} ORDER BY t.date DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    res.json({ rows, total, limit, offset });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/categories', isAuth, async (req, res) => {
  const [rows] = await db.query('SELECT DISTINCT category FROM transactions WHERE company_id=? ORDER BY category', [req.session.user.currentCompanyId]);
  res.json(rows.map(r => r.category));
});

router.get('/:id', isAuth, async (req, res) => {
  const [rows] = await db.query(`SELECT t.*, p.project_name, v.vendor_name, CONCAT(u.first_name,' ',u.last_name) AS authorName
    FROM transactions t LEFT JOIN projects p ON p.id=t.project_id LEFT JOIN vendors v ON v.id=t.vendor_id
    LEFT JOIN users u ON u.id=t.created_by WHERE t.id=?`, [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Не знайдено' });
  const [history] = await db.query(`SELECT th.*, CONCAT(u.first_name,' ',u.last_name) AS changedByName
    FROM transaction_history th LEFT JOIN users u ON u.id=th.changed_by WHERE th.transaction_id=? ORDER BY th.changed_at DESC`, [req.params.id]);
  res.json({ ...rows[0], history });
});

router.post('/import-csv', isAuth, canWrite, async (req, res) => {
  try {
    const { csv } = req.body;
    const cid = req.session.user.currentCompanyId;
    const userId = req.session.user.id;
    const lines = csv.trim().split('\n').filter(l => l.trim());
    if (lines.length < 2) return res.status(400).json({ error: 'CSV порожній або не містить даних' });
    const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, '').toLowerCase());
    const imported = [];
    const errors = [];

    for (let i = 1; i < lines.length; i++) {
      const vals = lines[i].split(',').map(v => v.trim().replace(/^"|"$/g, ''));
      const row = {};
      headers.forEach((h, idx) => { row[h] = vals[idx] || ''; });
      try {
        if (!row.type || !row.date || !row.amount) {
          errors.push(`Рядок ${i + 1}: обов'язкові поля type, date, amount`);
          continue;
        }
        const id = crypto.randomUUID();
        await db.query(
          `INSERT INTO transactions (id,company_id,created_by,type,date,category,amount,status,source,description) VALUES (?,?,?,?,?,?,?,?,?,?)`,
          [id, cid, userId, row.type, row.date, row.category || 'Інше', parseFloat(row.amount) || 0, row.status || 'Completed', 'CSV_Import', row.description || null]
        );
        imported.push(id);
      } catch (e) {
        errors.push(`Рядок ${i + 1}: ${e.message}`);
      }
    }
    res.json({ imported: imported.length, errors });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/', isAuth, canWrite, async (req, res) => {
  try {
    const cid = req.session.user.currentCompanyId;
    const { type, date, category, amount, status, source, description, project_id, vendor_id } = req.body;
    const id = crypto.randomUUID();
    await db.query(`INSERT INTO transactions (id,company_id,project_id,vendor_id,created_by,type,date,category,amount,status,source,description)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`, [id, cid, project_id||null, vendor_id||null, req.session.user.id, type, date, category, parseFloat(amount), status||'Completed', source||'Manual', description||null]);
    res.json({ id });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.put('/:id', isAuth, canWrite, async (req, res) => {
  try {
    const { type, date, category, amount, status, description, project_id, vendor_id } = req.body;
    await db.query(`UPDATE transactions SET type=?,date=?,category=?,amount=?,status=?,description=?,project_id=?,vendor_id=?,created_by=? WHERE id=?`,
      [type, date, category, parseFloat(amount), status, description||null, project_id||null, vendor_id||null, req.session.user.id, req.params.id]);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.delete('/:id', isAuth, canWrite, async (req, res) => {
  try {
    await db.query('DELETE FROM transactions WHERE id=? AND company_id=?', [req.params.id, req.session.user.currentCompanyId]);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
