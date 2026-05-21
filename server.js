require('dotenv').config();
const express = require('express');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const http = require('http');
const socketIo = require('socket.io');
const mongoose = require('mongoose');
const Lot = require('./models/Lot');
const User = require('./models/User');
const auctionManager = require('./auctionEngine');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

// Подключение к MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/hybridmarket')
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error(err));

// Сессии
app.use(session({
  secret: process.env.SESSION_SECRET || 'secret',
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({ mongoUrl: mongoose.connection.client.s.url })
}));

app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Аутентификация (упрощённая)
app.use((req, res, next) => {
  if (req.session.userId) {
    User.findById(req.session.userId).then(user => {
      req.user = user;
      next();
    });
  } else {
    req.user = null;
    next();
  }
});

const authRoutes = require('./routes/auth');
const lotRoutes = require('./routes/lots');
app.use('/auth', authRoutes);
app.use('/lots', lotRoutes);

// Главная страница с картой и поиском
app.get('/', async (req, res) => {
  const { lat, lng, radius, type } = req.query;
  let filter = {};
  if (lat && lng) {
    filter.location = {
      $nearSphere: {
        $geometry: { type: "Point", coordinates: [parseFloat(lng), parseFloat(lat)] },
        $maxDistance: (radius || 5000) // метры
      }
    };
  }
  if (type && type !== 'all') filter.type = type;
  
  const lots = await Lot.find(filter).sort('-createdAt').limit(50);
  res.render('index', { lots, user: req.user, query: req.query });
});

// WebSocket для аукционов и чата
io.on('connection', (socket) => {
  socket.on('joinAuction', (lotId) => {
    socket.join(`auction_${lotId}`);
  });

  socket.on('placeBid', async (data) => {
    const { lotId, userId, amount } = data;
    const result = await auctionManager.placeBid(lotId, userId, amount);
    if (result.success) {
      io.to(`auction_${lotId}`).emit('newBid', {
        userId,
        amount: result.currentPrice,
        endTime: result.endTime
      });
    } else {
      socket.emit('bidError', result.error);
    }
  });

  // Чат между пользователями
  socket.on('chatMessage', (data) => {
    const { lotId, from, to, message } = data;
    io.to(`chat_${lotId}`).emit('message', { from, message });
  });

  socket.on('joinChat', (lotId) => {
    socket.join(`chat_${lotId}`);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));