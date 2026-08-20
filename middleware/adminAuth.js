function requireAdmin(req, res, next) {
  const password = req.header('x-admin-password');
  if (!process.env.ADMIN_PASSWORD) {
    return res.status(500).json({ error: 'El servidor no tiene configurada ADMIN_PASSWORD' });
  }
  if (!password || password !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Contraseña incorrecta' });
  }
  next();
}

module.exports = requireAdmin;
