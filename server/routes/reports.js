const router = require('express').Router();
const db = require('../config/db');
const { isAuth } = require('../middleware/auth');

router.get('/pl', isAuth, async (req, res) => {
  const cid = req.session.user.currentCompanyId;
  const { startDate, endDate } = req.query;
  const [rows] = await db.query(`SELECT p.project_name, p.budget,
    SUM(CASE WHEN t.type='Income' THEN t.amount ELSE 0 END) AS revenue,
    SUM(CASE WHEN t.type='Expense' THEN t.amount ELSE 0 END) AS expenses,
    SUM(CASE WHEN t.type='Income' THEN t.amount ELSE -t.amount END) AS profit
    FROM projects p LEFT JOIN transactions t ON t.project_id=p.id AND t.status='Completed'
    AND t.date BETWEEN ? AND ? WHERE p.company_id=? GROUP BY p.id ORDER BY profit DESC`,
    [startDate||'2020-01-01', endDate||'2030-12-31', cid]);
  res.json(rows);
});

router.get('/monthly', isAuth, async (req, res) => {
  const cid = req.session.user.currentCompanyId;
  const [rows] = await db.query(`SELECT DATE_FORMAT(date,'%Y-%m') AS month,
    SUM(CASE WHEN type='Income' THEN amount ELSE 0 END) AS income,
    SUM(CASE WHEN type='Expense' THEN amount ELSE 0 END) AS expenses,
    SUM(CASE WHEN type='Income' THEN amount ELSE -amount END) AS net
    FROM transactions WHERE company_id=? AND status='Completed' GROUP BY month ORDER BY month`, [cid]);
  res.json(rows);
});

router.get('/categories', isAuth, async (req, res) => {
  const cid = req.session.user.currentCompanyId;
  const [rows] = await db.query(`SELECT category, type, COUNT(*) AS cnt, SUM(amount) AS total, AVG(amount) AS avg
    FROM transactions WHERE company_id=? AND status='Completed' GROUP BY category,type ORDER BY total DESC`, [cid]);
  res.json(rows);
});

router.get('/vendors', isAuth, async (req, res) => {
  const cid = req.session.user.currentCompanyId;
  const [rows] = await db.query(`SELECT v.vendor_name, COUNT(t.id) AS cnt, SUM(t.amount) AS total
    FROM vendors v JOIN transactions t ON t.vendor_id=v.id AND t.type='Expense' AND t.status='Completed'
    WHERE v.company_id=? GROUP BY v.id ORDER BY total DESC LIMIT 10`, [cid]);
  res.json(rows);
});

router.get('/cashflow', isAuth, async (req, res) => {
  const cid = req.session.user.currentCompanyId;
  const { startDate, endDate } = req.query;
  const sd = startDate || new Date(new Date().getFullYear(), 0, 1).toISOString().substring(0, 10);
  const ed = endDate || new Date().toISOString().substring(0, 10);

  // Monthly cash flow
  const [monthly] = await db.query(`
    SELECT DATE_FORMAT(date,'%Y-%m') AS month,
      SUM(CASE WHEN type='Income'  AND status='Completed' THEN amount ELSE 0 END) AS inflow,
      SUM(CASE WHEN type='Expense' AND status='Completed' THEN amount ELSE 0 END) AS outflow,
      SUM(CASE WHEN status='Completed' THEN CASE WHEN type='Income' THEN amount ELSE -amount END ELSE 0 END) AS net
    FROM transactions WHERE company_id=? AND date BETWEEN ? AND ?
    GROUP BY month ORDER BY month`, [cid, sd, ed]);

  // Running balance (cumulative)
  let running = 0;
  const withBalance = monthly.map(r => {
    running += Number(r.net);
    return { ...r, balance: running };
  });

  // Summary totals
  const [[totals]] = await db.query(`
    SELECT
      SUM(CASE WHEN type='Income'  AND status='Completed' THEN amount ELSE 0 END) AS totalInflow,
      SUM(CASE WHEN type='Expense' AND status='Completed' THEN amount ELSE 0 END) AS totalOutflow,
      SUM(CASE WHEN status='Completed' THEN CASE WHEN type='Income' THEN amount ELSE -amount END ELSE 0 END) AS netCashFlow
    FROM transactions WHERE company_id=? AND date BETWEEN ? AND ?`, [cid, sd, ed]);

  res.json({ monthly: withBalance, totals, startDate: sd, endDate: ed });
});

module.exports = router;
