const router = require('express').Router();
const db = require('../config/db');
const { isAuth } = require('../middleware/auth');

router.get('/', isAuth, async (req, res) => {
  const cid = req.session.user.currentCompanyId;
  const [rows] = await db.query(`SELECT u.id,u.first_name,u.last_name,u.email,u.role,u.is_active,u.created_at,cu.role_in_company
    FROM users u JOIN company_users cu ON cu.user_id=u.id WHERE cu.company_id=?`, [cid]);
  res.json(rows);
});

module.exports = router;
