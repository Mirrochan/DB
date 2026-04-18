const router = require('express').Router();
const db = require('../config/db');
const { isAuth } = require('../middleware/auth');

router.get('/', isAuth, async (req, res) => {
  const cid = req.session.user.currentCompanyId;
  const [rows] = await db.query(`SELECT al.*, CONCAT(u.first_name,' ',u.last_name) AS userName
    FROM audit_logs al LEFT JOIN users u ON u.id=al.user_id
    WHERE al.company_id=? ORDER BY al.created_at DESC LIMIT 200`, [cid]);
  res.json(rows);
});

module.exports = router;
