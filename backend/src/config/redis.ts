import { createClient, RedisClientType } from 'redis';
import config from './index';
import logger from '../utils/logger';

const client: RedisClientType = createClient({
  socket: {
    host: config.redis.host,
    port: config.redis.port,
  },
  password: config.redis.password,
});

client.on('connect', () => {
  logger.info('Redis connected');
});

client.on('error', (err) => {
  logger.error('Redis error:', err);
});

client.connect().catch((err) => {
  logger.error('Failed to connect to Redis:', err);
});

export default client;
