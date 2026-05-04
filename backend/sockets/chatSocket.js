const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const Message = require('../models/Message');
const { setIo } = require('../utils/socket');

const initChatSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: true,
      methods: ['GET', 'POST'],
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Authentication error'));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      socket.isAdmin = socket.handshake.auth?.role === 'admin';
      socket.userName = socket.handshake.auth?.name || 'Unknown';
      next();
    } catch (error) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    const room = socket.userId;
    socket.join(room);

    if (socket.isAdmin) {
      socket.join('admins');
    }

    socket.on('join_room', (userRoom) => {
      if (!userRoom) return;
      if (socket.isAdmin || userRoom === socket.userId) {
        socket.join(userRoom);
      }
    });

    socket.on('send_message', async ({ room: userRoom, content }) => {
      if (!userRoom || !content) return;

      try {
        const message = await Message.create({
          userId: userRoom,
          senderId: socket.userId,
          senderName: socket.userName,
          content,
          isAdmin: socket.isAdmin,
        });

        io.to(userRoom).emit('receive_message', message);
        if (socket.isAdmin) {
          io.to('admins').emit('notification', { room: userRoom, message });
        }
      } catch (error) {
        console.error('Socket error saving message:', error.message);
      }
    });
  });

  setIo(io);
  return io;
};

module.exports = initChatSocket;
