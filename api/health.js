module.exports = function handler(req, res) {
  res.status(200).json({
    status: 'ok',
    app: 'Agranusa Master Plan Engineering',
    timestamp: new Date().toISOString()
  });
};
