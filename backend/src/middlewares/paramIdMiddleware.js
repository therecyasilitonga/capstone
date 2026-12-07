// Memastikan parameter :id berupa bilangan bulat positif sebelum menyentuh database
function validasiIdParam(req, res, next, id) {
  if (!/^\d+$/.test(id) || Number(id) > 2147483647) {
    return res.status(400).json({ success: false, message: 'ID tidak valid' });
  }
  next();
}

module.exports = validasiIdParam;
