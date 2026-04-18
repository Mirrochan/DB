const router = require('express').Router();
const db = require('../config/db');
const { isAuth } = require('../middleware/auth');

router.get('/', isAuth, async (req, res) => {
  const cid = req.session.user.currentCompanyId;
  const [sub] = await db.query('SELECT * FROM company_subscriptions WHERE company_id=? AND status="active" LIMIT 1', [cid]);
  const [usage] = await db.query(`SELECT feature_type, SUM(tokens_used) AS total, COUNT(*) AS cnt
    FROM token_usage WHERE company_id=? AND usage_date>=DATE_FORMAT(CURDATE(),'%Y-%m-01') GROUP BY feature_type ORDER BY total DESC`, [cid]);
  res.json({ subscription: sub[0]||null, usage });
});

module.exports = router;
