const mongoose = require('mongoose');

const lotSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  type: { type: String, enum: ['ad', 'catalog', 'auction'], required: true },
  price: Number,
  currentBid: Number,
  bidIncrement: Number,
  endTime: Date,
  highestBidder: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  autoBid: [{ userId: mongoose.Schema.Types.ObjectId, maxAmount: Number }],
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true }
  },
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  images: [String],
  createdAt: { type: Date, default: Date.now }
});

lotSchema.index({ location: '2dsphere' });
module.exports = mongoose.model('Lot', lotSchema);