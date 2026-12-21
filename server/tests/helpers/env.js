Object.assign(process.env, {
  NODE_ENV: 'test',
  MONGO_URI: 'mongodb://127.0.0.1:27017/unused-tests-start-their-own-server',
  JWT_SECRET: 'test-jwt-secret-that-is-long-enough-123456',
  WEBHOOK_SECRET: 'test-webhook-secret-value',
});
