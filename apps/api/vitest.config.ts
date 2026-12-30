import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

// Your .env says where Postgres and Redis are. Tests then use their own database (memex_test)
// and their own Redis database (15), so they can empty both without touching your local data.
if (existsSync('.env')) process.loadEnvFile('.env');
const at = (url: string | undefined, fallback: string, path: string) =>
  Object.assign(new URL(url ?? fallback), { pathname: path }).href;

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    globalSetup: 'test/globalSetup.ts',
    setupFiles: 'test/setup.ts',
    // Every file shares the one test database.
    fileParallelism: false,
    env: {
      NODE_ENV: 'test',
      LOG_LEVEL: 'fatal',
      DATABASE_URL: at(
        process.env.DATABASE_URL,
        'postgres://memex:memex_local@localhost:5432/memex',
        '/memex_test',
      ),
      REDIS_URL: at(process.env.REDIS_URL, 'redis://localhost:6379', '/15'),
      JWT_SECRET: 'test-only-jwt-secret-that-is-long-enough',
      OTP_PEPPER: 'test-only-otp-pepper-that-is-long-enough',
      SMTP_HOST: 'localhost',
      SMTP_PORT: '1025',
      SMTP_USER: '',
      SMTP_PASS: '',
      MAIL_FROM: 'MemeX <login@memex.test>',
      PLAY_REVIEW_EMAIL: 'review@example.com',
      PLAY_REVIEW_CODE: '424242',
    },
  },
});
