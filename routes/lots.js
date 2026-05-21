const express = require('express');
const router = express.Router();
const Lot = require('../models/Lot');

router.post('/create', async (req, res) => {
  if (!req.user) return res.status(401).send('Войдите');
  const { title, description, type, price, lat, lng, endTime, bidIncrement } = req.body;
  const lot = new Lot({
    title,
    description,
    type,
    price,
    location: { coordinates: [parseFloat(lng), parseFloat(lat)] },
    seller: req.user._id,
    endTime: type === 'auction' ? new Date(endTime) : undefined,
    bidIncrement: type === 'auction' ? (bidIncrement || 1) : undefined
  });
  await lot.save();
  res.redirect('/');
});

router.get('/:id', async (req, res) => {
  const lot = await Lot.findById(req.params.id).populate('seller highestBidder');
  if (!lot) return res.status(404).send('Не найден');
  res.render('lot', { lot, user: req.user });
});

module.exports = router;