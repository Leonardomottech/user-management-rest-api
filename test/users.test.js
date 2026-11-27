import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { openUsersRepository } from '../src/repositories/users.js';

const example = { first_name: 'Ana', last_name: 'Exemplo', email: 'ana@example.com' };

function apiFor(testContext) {
  const users = openUsersRepository(':memory:');
  testContext.after(() => users.close());
  return request(createApp(users));
}

async function createUser(api, data = example) {
  const response = await api.post('/users').send(data).expect(201).expect('Content-Type', /json/);
  return response;
}

test('GET /users lista um array vazio e POST inclui o novo usuário na lista', async (t) => {
  const api = apiFor(t);
  await api.get('/users').expect(200, []);
  const { body: user, headers } = await createUser(api, { ...example, first_name: ' Ana ' });
  assert.match(user.id, /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
  assert.equal(headers.location, `/users/${user.id}`);
  assert.deepEqual(user, { id: user.id, ...example });
  await api.get('/users').expect(200, [user]);
});

test('GET /users/:id retorna o usuário pelo UUID', async (t) => {
  const api = apiFor(t);
  const { body: user } = await createUser(api);
  await api.get(`/users/${user.id}`).expect(200, user);
  await api.get(`/users/${user.id.toUpperCase()}`).expect(200, user);
});

test('PUT /users/:id substitui todos os campos mantendo o UUID', async (t) => {
  const api = apiFor(t);
  const { body: user } = await createUser(api);
  const replacement = { first_name: 'Bia', last_name: 'Silva', email: 'bia@example.com' };
  const expected = { id: user.id, ...replacement };
  await api.put(`/users/${user.id}`).send(replacement).expect(200, expected);
  await api.get(`/users/${user.id}`).expect(200, expected);
});

test('PATCH /users/:id altera apenas os campos enviados', async (t) => {
  const api = apiFor(t);
  const { body: user } = await createUser(api);
  const update = { email: 'ana.novo@example.com' };
  const expected = { ...user, ...update };
  await api.patch(`/users/${user.id}`).send(update).expect(200, expected);
  await api.get(`/users/${user.id}`).expect(200, expected);
});

test('DELETE /users/:id exclui o usuário e responde sem corpo', async (t) => {
  const api = apiFor(t);
  const { body: user } = await createUser(api);
  const response = await api.delete(`/users/${user.id}`).expect(204);
  assert.equal(response.text, '');
  await api.get(`/users/${user.id}`).expect(404);
  await api.get('/users').expect(200, []);
});

test('rotas por ID retornam 404 para um UUID v4 inexistente', async (t) => {
  const api = apiFor(t);
  const path = `/users/${randomUUID()}`;
  const expected = { error: 'Usuário não encontrado.' };
  await api.get(path).expect(404, expected);
  await api.put(path).send(example).expect(404, expected);
  await api.patch(path).send({ email: example.email }).expect(404, expected);
  await api.delete(path).expect(404, expected);
});

test('UUID inválido ou de outra versão retorna 400', async (t) => {
  const api = apiFor(t);
  const path = '/users/invalido';
  const expected = { error: 'O ID deve ser um UUID v4.' };
  await api.get(path).expect(400, expected);
  await api.put(path).send(example).expect(400, expected);
  await api.patch(path).send({ email: example.email }).expect(400, expected);
  await api.delete(path).expect(400, expected);
  await api.get('/users/123e4567-e89b-12d3-a456-426614174000').expect(400, expected);
});

test('POST rejeita valores inválidos, campos extras e propriedades ausentes', async (t) => {
  const api = apiFor(t);
  const invalidBodies = [
    { first_name: 'Ana' },
    { ...example, id: randomUUID() },
    { ...example, first_name: '   ' },
    { ...example, last_name: 123 },
    { ...example, last_name: 'a'.repeat(101) },
    { ...example, email: 'email-invalido' },
    { ...example, email: 'a..b@example.com' },
    { ...example, email: 'ana@example..com' },
    { ...example, email: null },
    [],
    {}
  ];
  for (const body of invalidBodies) {
    await api.post('/users').send(body).expect(400).expect('Content-Type', /json/);
  }
  await api.get('/users').expect(200, []);
});

test('PUT incompleto e PATCH vazio ou desconhecido preservam os dados', async (t) => {
  const api = apiFor(t);
  const { body: user } = await createUser(api);
  const path = `/users/${user.id}`;
  await api.put(path).send({ first_name: 'Bia' }).expect(400);
  await api.patch(path).send({}).expect(400);
  await api.patch(path).send({ id: randomUUID() }).expect(400);
  await api.get(path).expect(200, user);
});

test('valida mídia, JSON e tamanho do corpo e responde em JSON', async (t) => {
  const api = apiFor(t);
  await api.post('/users').expect(400);
  await api.post('/users').type('text/plain').send('texto').expect(415).expect('Content-Type', /json/);
  await api.post('/users').type('json').send('{').expect(400).expect('Content-Type', /json/);
  await api.post('/users').send({ ...example, first_name: 'a'.repeat(17000) }).expect(413);
});

test('a rota inicial responde e caminhos desconhecidos retornam 404 em JSON', async (t) => {
  const api = apiFor(t);
  await api.get('/').expect(200).expect(/Bem-vindo/);
  await api.get('/desconhecido').expect(404, { error: 'Rota não encontrada.' });
  await api.get('/users/%ZZ').expect(400).expect('Content-Type', /json/);
});

test('Swagger UI e OpenAPI disponibilizam os seis métodos do CRUD', async (t) => {
  const api = apiFor(t);
  await api.get('/docs/').expect(200).expect(/Swagger UI/);
  await api.get('/docs/swagger-ui-bundle.js').expect(200);
  const { body } = await api.get('/openapi.json').expect(200).expect('Content-Type', /json/);
  assert.equal(body.openapi, '3.1.0');
  assert.deepEqual(Object.keys(body.paths['/users']).sort(), ['get', 'post']);
  assert.deepEqual(Object.keys(body.paths['/users/{id}']).sort(), ['delete', 'get', 'parameters', 'patch', 'put']);
});

test('SQLite preserva os dados após fechar e reabrir o banco', async () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'users-api-'));
  const databasePath = join(tempDir, 'users.sqlite');
  let users;
  try {
    users = openUsersRepository(databasePath);
    const { body: user } = await createUser(request(createApp(users)));
    users.close();
    users = undefined;
    users = openUsersRepository(databasePath);
    await request(createApp(users)).get(`/users/${user.id}`).expect(200, user);
  } finally {
    users?.close();
    rmSync(tempDir, { recursive: true, force: true });
  }
});
