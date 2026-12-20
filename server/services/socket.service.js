const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const env = require('../config/env');

let ioInstance = null;

const initSocket = (httpServer) => {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: env.clientUrl,
      credentials: true,
      methods: ['GET', 'POST'],
    },
  });

  ioInstance.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (token) {
        const decoded = jwt.verify(token, env.jwtSecret);
        socket.user = decoded;
      }
    } catch (_) {
      // Allow anonymous socket connections if needed; authenticated joins happen only for verified tokens
    }
    next();
  });

  ioInstance.on('connection', (socket) => {
    if (socket.user?.id) {
      socket.join(`user:${socket.user.id}`);
    }
    if (socket.user?.role) {
      socket.join(`role:${socket.user.role}`);
    }

    socket.on('disconnect', () => {});
  });

  return ioInstance;
};

const getIO = () => ioInstance;

const emitToUser = (userId, event, payload) => {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${userId.toString()}`).emit(event, payload);
};

const emitToRoles = (roles = [], event, payload) => {
  if (!ioInstance || !roles.length) return;
  roles.forEach((role) => {
    ioInstance.to(`role:${role}`).emit(event, payload);
  });
};

module.exports = { initSocket, getIO, emitToUser, emitToRoles };
