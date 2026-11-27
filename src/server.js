import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createApp } from './app.js';
import { openUsersRepository } from './repositories/users.js';

const host = '127.0.0.1';
const port = Number(process.env.PORT ?? 5000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT deve ser um inteiro entre 1 e 65535.');
}

const configuredPath = process.env.DB_PATH ?? 'data/users.sqlite';
const databasePath = configuredPath === ':memory:' ? configuredPath : resolve(configuredPath);
if (databasePath !== ':memory:') mkdirSync(dirname(databasePath), { recursive: true });

const users = openUsersRepository(databasePath);
const server = createApp(users).listen(port, host, () => {
  console.log(`Servidor em http://${host}:${port}`);
});

server.once('close', () => users.close());
