const { asyncHandler } = require("./src/async.handler");
const { authenticationHandler } = require("./src/authentication.handler");
const { corsHandler } = require("./src/cors.handler");
const { encryptHandler, decryptHandler } = require("./src/encryption.handler");
const { errorHandler } = require("./src/error.handler");
const {
  transports,
  initLogger,
  streamHandler,
  logHandler,
} = require("./src/log.handler");
const { initMongo } = require("./src/mongo.handler");
const { notFoundHandler } = require("./src/notFound.handler");
const { hashHandler, passwordHandler } = require("./src/password.handler");
const { initPostgres, postgresHandler } = require("./src/postgres.handler");
const { initQueue } = require("./src/queue.handler");
const { rateLimitHandler } = require("./src/rateLimit.handler");
const { initRedis } = require("./src/redis.handler");
const { socketHandler } = require("./src/socket.handler");
const { tokenHandler } = require("./src/token.handler");
const { uploadHandler } = require("./src/upload.handler");

module.exports = {
  asyncHandler,
  authenticationHandler,
  corsHandler,
  encryptHandler,
  decryptHandler,
  errorHandler,
  transports,
  initLogger,
  streamHandler,
  logHandler,
  initMongo,
  notFoundHandler,
  hashHandler,
  passwordHandler,
  initPostgres,
  postgresHandler,
  initQueue,
  rateLimitHandler,
  initRedis,
  socketHandler,
  tokenHandler,
  uploadHandler,
};
