import { DatabaseSync } from 'node:sqlite';
import { v4 as uuidv4 } from 'uuid';

export function openUsersRepository(databasePath) {
  const db = new DatabaseSync(databasePath, { timeout: 5000 });
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT NOT NULL PRIMARY KEY,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      email TEXT NOT NULL
    ) STRICT
  `);

  const list = db.prepare('SELECT id, first_name, last_name, email FROM users ORDER BY rowid');
  const get = db.prepare('SELECT id, first_name, last_name, email FROM users WHERE id = ?');
  const insert = db.prepare(`
    INSERT INTO users (id, first_name, last_name, email) VALUES (?, ?, ?, ?)
    RETURNING id, first_name, last_name, email
  `);
  const update = db.prepare(`
    UPDATE users
    SET first_name = COALESCE(?, first_name),
        last_name = COALESCE(?, last_name),
        email = COALESCE(?, email)
    WHERE id = ?
    RETURNING id, first_name, last_name, email
  `);
  const remove = db.prepare('DELETE FROM users WHERE id = ?');

  return {
    list: () => list.all(),
    get: (id) => get.get(id),
    create: ({ first_name, last_name, email }) => insert.get(uuidv4(), first_name, last_name, email),
    update: (id, { first_name, last_name, email }) =>
      update.get(first_name ?? null, last_name ?? null, email ?? null, id),
    remove: (id) => remove.run(id).changes > 0,
    close: () => db.close()
  };
}
