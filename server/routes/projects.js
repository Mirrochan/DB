const router = require('express').Router();
const db = require('../config/db');
const { isAuth, hasRole } = require('../middleware/auth');
const crypto = require('crypto');

const canWrite = hasRole('Owner', 'Admin', 'Operator');

router.get('/', isAuth, async (req, res) => {
  const cid = req.session.user.currentCompanyId;
  const [rows] = await db.query(`SELECT p.*, 
    COALESCE(SUM(CASE WHEN t.type='Expense' AND t.status='Completed' THEN t.amount END),0) AS spent,
    COALESCE(SUM(CASE WHEN t.type='Income' AND t.status='Completed' THEN t.amount END),0) AS earned,
    COUNT(t.id) AS txCount FROM projects p LEFT JOIN transactions t ON t.project_id=p.id
    WHERE p.company_id=? GROUP BY p.id ORDER BY p.created_at DESC`, [cid]);
  res.json(rows);
});

router.post('/', isAuth, canWrite, async (req, res) => {
  try {
    const cid = req.session.user.currentCompanyId;
    const { project_name, project_code, budget, status, start_date, end_date } = req.body;
    const id = crypto.randomUUID();
    await db.query('INSERT INTO projects (id,company_id,project_name,project_code,budget,status,start_date,end_date) VALUES (?,?,?,?,?,?,?,?)',
      [id, cid, project_name, project_code||null, parseFloat(budget)||0, status||'Active', start_date||null, end_date||null]);
    res.json({ id });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.put('/:id', isAuth, canWrite, async (req, res) => {
  try {
    const { project_name, project_code, budget, status, start_date, end_date } = req.body;
    await db.query('UPDATE projects SET project_name=?,project_code=?,budget=?,status=?,start_date=?,end_date=? WHERE id=?',
      [project_name, project_code, parseFloat(budget)||0, status, start_date||null, end_date||null, req.params.id]);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.delete('/:id', isAuth, canWrite, async (req, res) => {
  try { await db.query('DELETE FROM projects WHERE id=?', [req.params.id]); res.json({ ok: true }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
