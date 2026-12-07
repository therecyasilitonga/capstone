function roleMiddleware(...rolesDiizinkan) {
  return (req, res, next) => {
    if (!req.user || !rolesDiizinkan.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses untuk melakukan aksi ini',
      });
    }
    next();
  };
}

module.exports = roleMiddleware;