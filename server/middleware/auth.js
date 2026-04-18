function isAuth(req, res, next) {
  if (req.session?.user) return next();
  res.status(401).json({ error: 'Не авторизовано' });
}

function hasRole(...roles) {
  return (req, res, next) => {
    if (!req.session?.user) return res.status(401).json({ error: 'Не авторизовано' });
    if (roles.includes(req.session.user.role)) return next();
    res.status(403).json({ error: 'Недостатньо прав' });
  };
}

module.exports = { isAuth, hasRole };
