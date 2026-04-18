const router = require('express').Router();
const db = require('../config/db');
const { isAuth } = require('../middleware/auth');

router.get('/', isAuth, async (req, res) => {
  try {
    const cid = req.session.user.currentCompanyId;
    if (!cid) return res.json({ stats: null });
    const [stats] = await db.query(`SELECT
      SUM(CASE WHEN type='Income' AND status='Completed' THEN amount ELSE 0 END) AS totalIncome,
      SUM(CASE WHEN type='Expense' AND status='Completed' THEN amount ELSE 0 END) AS totalExpenses,
      SUM(CASE WHEN status='Completed' THEN CASE WHEN type='Income' THEN amount ELSE -amount END ELSE 0 END) AS balance,
      COUNT(CASE WHEN status='Completed' THEN 1 END) AS completedCount,
      COUNT(CASE WHEN status='Pending' THEN 1 END) AS pendingCount,
      COUNT(*) AS totalCount FROM transactions WHERE company_id=?`, [cid]);
    const [monthly] = await db.query(`SELECT DATE_FORMAT(date,'%Y-%m') AS month,
      SUM(CASE WHEN type='Income' THEN amount ELSE 0 END) AS income,
      SUM(CASE WHEN type='Expense' THEN amount ELSE 0 END) AS expenses
      FROM transactions WHERE company_id=? AND status='Completed'
      GROUP BY month ORDER BY month DESC LIMIT 6`, [cid]);
    const [topCat] = await db.query(`SELECT category, SUM(amount) AS total, COUNT(*) AS cnt
      FROM transactions WHERE company_id=? AND status='Completed' GROUP BY category ORDER BY total DESC LIMIT 5`, [cid]);
    const [recent] = await db.query(`SELECT t.*, p.project_name, v.vendor_name FROM transactions t
      LEFT JOIN projects p ON p.id=t.project_id LEFT JOIN vendors v ON v.id=t.vendor_id
      WHERE t.company_id=? ORDER BY t.date DESC LIMIT 10`, [cid]);
    const [sub] = await db.query(`SELECT cs.*, COALESCE(SUM(tu.tokens_used),0) AS usedTokens
      FROM company_subscriptions cs LEFT JOIN token_usage tu ON tu.company_id=cs.company_id
      AND tu.usage_date>=DATE_FORMAT(CURDATE(),'%Y-%m-01')
      WHERE cs.company_id=? AND cs.status='active' GROUP BY cs.id LIMIT 1`, [cid]);
    res.json({ stats: stats[0], monthly: monthly.reverse(), topCategories: topCat, recent, subscription: sub[0] || null });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
