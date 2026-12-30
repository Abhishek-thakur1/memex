import pg from 'pg';
import type { TestProject } from 'vitest/node';

/** Starts from an empty memex_test database, so the migrations run from the first one. */
export default async function setup(project: TestProject): Promise<void> {
  const url = new URL(project.config.env.DATABASE_URL ?? '');
  const name = url.pathname.slice(1);
  if (name !== 'memex_test') throw new Error(`Refusing to reset the database "${name}"`);
  url.pathname = '/postgres';
  const admin = new pg.Client({ connectionString: url.href });
  await admin.connect();
  await admin.query('drop database if exists memex_test with (force)');
  await admin.query('create database memex_test');
  await admin.end();
}
