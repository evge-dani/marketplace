const Lot = require('./models/Lot');

class AuctionEngine {
  async placeBid(lotId, userId, amount) {
    const lot = await Lot.findById(lotId);
    if (!lot) return { success: false, error: 'Лот не найден' };
    if (lot.type !== 'auction') return { success: false, error: 'Это не аукцион' };
    if (new Date() > lot.endTime) return { success: false, error: 'Аукцион завершён' };
    if (amount < (lot.currentBid || lot.price) + (lot.bidIncrement || 1)) {
      return { success: false, error: 'Ставка меньше минимальной' };
    }
    const timeLeft = lot.endTime - new Date();
    if (timeLeft < 120000) {
      lot.endTime = new Date(Date.now() + 180000);
    }
    if (lot.highestBidder && lot.highestBidder.toString() !== userId) {
      const prevMaxAuto = lot.autoBid.find(a => a.userId.toString() === lot.highestBidder.toString());
      if (prevMaxAuto && prevMaxAuto.maxAmount >= amount) {
        lot.currentBid = amount + lot.bidIncrement;
        lot.highestBidder = lot.highestBidder;
      } else {
        lot.currentBid = amount;
        lot.highestBidder = userId;
      }
    } else {
      lot.currentBid = amount;
      lot.highestBidder = userId;
    }
    await lot.save();
    return { success: true, currentPrice: lot.currentBid, endTime: lot.endTime };
  }

  async setAutoBid(lotId, userId, maxAmount) {
    const lot = await Lot.findById(lotId);
    if (!lot) return false;
    const existing = lot.autoBid.find(a => a.userId.toString() === userId);
    if (existing) existing.maxAmount = maxAmount;
    else lot.autoBid.push({ userId, maxAmount });
    await lot.save();
    return true;
  }
}

module.exports = new AuctionEngine();