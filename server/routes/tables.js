const router = require('express').Router();
const db = require('../config/db');
const { isAuth, hasRole } = require('../middleware/auth');

router.use(isAuth, hasRole('Owner', 'Admin'));

// List all tables
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`SELECT TABLE_NAME AS name, TABLE_ROWS AS rowCount,
      ROUND(DATA_LENGTH/1024,1) AS sizeKB, TABLE_COMMENT AS comment, CREATE_TIME AS createdAt
      FROM information_schema.TABLES WHERE TABLE_SCHEMA='finsight' ORDER BY TABLE_NAME`);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Table structure (columns)
router.get('/:name/structure', async (req, res) => {
  try {
    const [cols] = await db.query(`SELECT COLUMN_NAME AS name, COLUMN_TYPE AS type, IS_NULLABLE AS nullable,
      COLUMN_KEY AS key2, COLUMN_DEFAULT AS defaultVal, EXTRA AS extra
      FROM information_schema.COLUMNS WHERE TABLE_SCHEMA='finsight' AND TABLE_NAME=? ORDER BY ORDINAL_POSITION`, [req.params.name]);
    const [indexes] = await db.query('SHOW INDEX FROM ??', [req.params.name]);
    const [fks] = await db.query(`SELECT COLUMN_NAME AS col, REFERENCED_TABLE_NAME AS refTable, REFERENCED_COLUMN_NAME AS refCol,
      CONSTRAINT_NAME AS constraintName FROM information_schema.KEY_COLUMN_USAGE
      WHERE TABLE_SCHEMA='finsight' AND TABLE_NAME=? AND REFERENCED_TABLE_NAME IS NOT NULL`, [req.params.name]);
    res.json({ columns: cols, indexes, foreignKeys: fks });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Browse table data
router.get('/:name/data', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;
    const [rows] = await db.query('SELECT * FROM ?? LIMIT ? OFFSET ?', [req.params.name, limit, offset]);
    const [countResult] = await db.query('SELECT COUNT(*) AS total FROM ??', [req.params.name]);
    res.json({ rows, total: countResult[0].total, limit, offset });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Insert row into table
router.post('/:name/rows', async (req, res) => {
  try {
    const data = req.body;
    const filtered = {};
    for (const [k, v] of Object.entries(data)) {
      if (v !== '' && v !== null && v !== undefined) filtered[k] = v;
    }
    if (!filtered.id) filtered.id = require('crypto').randomUUID();
    const keys = Object.keys(filtered);
    const vals = Object.values(filtered);
    const placeholders = keys.map(() => '?').join(',');
    await db.query(`INSERT INTO ?? (${keys.map(k=>`\`${k}\``).join(',')}) VALUES (${placeholders})`, [req.params.name, ...vals]);
    res.json({ ok: true, id: filtered.id });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Delete row from table
router.delete('/:name/rows/:id', async (req, res) => {
  try {
    const [pkCols] = await db.query(`SELECT COLUMN_NAME FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA='finsight' AND TABLE_NAME=? AND COLUMN_KEY='PRI'`, [req.params.name]);
    const pkCol = pkCols[0]?.COLUMN_NAME || 'id';
    await db.query(`DELETE FROM ?? WHERE \`${pkCol}\`=?`, [req.params.name, req.params.id]);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Add column to existing table
router.post('/:name/columns', async (req, res) => {
  try {
    const { name, type, nullable, defaultVal } = req.body;
    if (!name || !type) return res.status(400).json({ error: 'Вкажіть назву та тип колонки' });
    let def = `\`${name}\` ${type}`;
    if (!nullable) def += ' NOT NULL';
    if (defaultVal) def += ` DEFAULT ${defaultVal}`;
    await db.query(`ALTER TABLE \`${req.params.name}\` ADD COLUMN ${def}`);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Create new table
router.post('/', async (req, res) => {
  try {
    const { tableName, columns, foreignKeys } = req.body;
    if (!tableName || !columns?.length) return res.status(400).json({ error: 'Вкажіть назву та колонки' });
    const colDefs = columns.map(c => {
      let def = `\`${c.name}\` ${c.type}`;
      if (c.primaryKey) def += ' PRIMARY KEY';
      if (!c.nullable && !c.primaryKey) def += ' NOT NULL';
      if (c.defaultVal) def += ` DEFAULT ${c.defaultVal}`;
      return def;
    });
    const fkDefs = (foreignKeys || []).map(fk => {
      const constraintName = fk.constraintName || `fk_${tableName}_${fk.column}`;
      return `CONSTRAINT \`${constraintName}\` FOREIGN KEY (\`${fk.column}\`) REFERENCES \`${fk.refTable}\`(\`${fk.refColumn}\`)`;
    });
    const sql = `CREATE TABLE \`${tableName}\` (${[...colDefs, ...fkDefs].join(', ')})`;
    await db.query(sql);
    res.json({ ok: true, sql });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Drop table
router.delete('/:name', async (req, res) => {
  try {
    await db.query('SET FOREIGN_KEY_CHECKS=0');
    await db.query('DROP TABLE IF EXISTS ??', [req.params.name]);
    await db.query('SET FOREIGN_KEY_CHECKS=1');
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Execute raw SQL
router.post('/execute-sql', async (req, res) => {
  try {
    const { sql } = req.body;
    const [result] = await db.query(sql);
    res.json({ result: Array.isArray(result) ? result : { affectedRows: result.affectedRows, message: 'OK' } });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
