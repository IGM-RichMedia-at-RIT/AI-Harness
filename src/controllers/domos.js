const Domos = require('../models/domos.js');

const getDomos = (req, res) => res.json({ domos: Domos.listDomos() });

const reset = (req, res) => {
  Domos.clearDomos();
  return res.json({ domos: Domos.listDomos() });
};

module.exports = { getDomos, reset };
