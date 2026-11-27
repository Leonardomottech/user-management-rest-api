# User Management REST API

API REST de cadastro de usuários com Node.js, Express e SQLite. O projeto surgiu durante a graduação em Engenharia de Software na Universidade de Ribeirão Preto (UNAERP), no período de abril a junho de 2026. A cópia acadêmica recuperada contém arquivos de abril de 2026.

## Evolução do projeto

| Versão acadêmica | Versão para portfólio |
| --- | --- |
| JavaScript com ES Modules, Node.js e Express | Rotas, controllers, middlewares e repositório SQLite com responsabilidades definidas |
| Seis endpoints para listar, consultar, cadastrar, substituir, editar parcialmente e excluir usuários | Validação de entrada, códigos HTTP e respostas JSON consistentes |
| UUID v4 e usuários armazenados em um array em memória | UUID v4 e persistência em arquivo SQLite com consultas parametrizadas |
| Requisições manuais no Postman | Testes de integração com Supertest, Swagger UI e coleção Postman com verificações de status |

O ponto de partida foi o tutorial [How to Create a CRUD API, do freeCodeCamp](https://www.freecodecamp.org/news/create-crud-api-project/).

## Tecnologias e arquitetura

JavaScript com ES Modules, Node.js 24+, Express 5, SQLite via `node:sqlite`, UUID, Supertest e OpenAPI 3.1.

| Caminho | Responsabilidade |
| --- | --- |
| `src/server.js` | Configura o arquivo do banco e inicia o servidor HTTP |
| `src/app.js` | Monta o aplicativo Express e a documentação |
| `src/routes/` | Define caminhos, métodos e middlewares de cada operação |
| `src/controllers/` | Coordena as operações e monta as respostas HTTP |
| `src/middlewares/` | Valida as requisições e centraliza as respostas de erro |
| `src/repositories/` | Executa as operações no SQLite com parâmetros |
| `docs/`, `postman/` e `test/` | Reúnem a especificação OpenAPI, a coleção Postman e os testes de integração |

## Instalação e execução

Com Git, Node.js 24 ou superior e npm instalados:

```sh
git clone https://github.com/Leonardomottech/user-management-rest-api.git
cd user-management-rest-api
npm ci
npm start
```

A API escuta em `http://127.0.0.1:5000`. Para recarregar o servidor ao editar o código, use `npm run dev`.

| Variável de ambiente | Padrão | Uso |
| --- | --- | --- |
| `PORT` | `5000` | Porta do servidor local |
| `DB_PATH` | `data/users.sqlite` | Caminho do arquivo SQLite. Use `:memory:` para descartar os registros ao parar o processo. |

O arquivo SQLite é criado na primeira execução e fica fora do Git. A API é uma demonstração local sem autenticação. Use dados fictícios.

## Endpoints

| Método | Endpoint | Operação | Sucesso |
| --- | --- | --- | --- |
| GET | `/users` | Lista usuários em ordem de cadastro | `200 OK` |
| GET | `/users/:id` | Consulta um usuário pelo UUID v4 | `200 OK` |
| POST | `/users` | Cadastra um usuário e informa a URL no cabeçalho `Location` | `201 Created` |
| PUT | `/users/:id` | Substitui os três campos editáveis e preserva o UUID | `200 OK` |
| PATCH | `/users/:id` | Atualiza os campos enviados | `200 OK` |
| DELETE | `/users/:id` | Exclui o usuário | `204 No Content` |

Envie `application/json` em POST, PUT e PATCH. POST e PUT exigem `first_name`, `last_name` e `email`. PATCH exige pelo menos um desses campos. O servidor gera o UUID v4.

Respostas de erro usam o formato `{"error":"mensagem"}`. A API usa `400` para dados inválidos, `404` para usuário ou rota inexistente, `413` para corpos acima de 16 KiB, `415` para mídia ou codificação incompatível e `500` para falhas internas.

## Exemplos de requisições

Cadastre um usuário e copie o `id` retornado. Os exemplos usam `curl` em Bash.

```sh
curl -i -X POST http://127.0.0.1:5000/users \
  -H 'Content-Type: application/json' \
  -d '{"first_name":"Ana","last_name":"Exemplo","email":"ana@example.com"}'
```

Substitua `UUID_RETORNADO` pelo ID para consultar e atualizar o cadastro.

```sh
curl -i http://127.0.0.1:5000/users/UUID_RETORNADO

curl -i -X PATCH http://127.0.0.1:5000/users/UUID_RETORNADO \
  -H 'Content-Type: application/json' \
  -d '{"email":"ana.novo@example.com"}'
```

Abra o [Swagger UI](http://127.0.0.1:5000/docs/) para executar os seis endpoints no navegador. A especificação também está disponível em [docs/openapi.json](docs/openapi.json).

Importe a [coleção Postman](postman/user-management-rest-api.postman_collection.json) e execute as requisições na ordem da coleção. O POST preenche a variável `userId` com o UUID necessário para as operações seguintes. Ajuste `baseUrl` na coleção se alterar a porta.

## Testes

```sh
npm test
```

Os testes do Node.js com Supertest verificam os seis endpoints, entradas inválidas, usuários inexistentes, a documentação interativa e a persistência após reabrir o SQLite. A suíte usa bancos isolados em memória e um arquivo temporário para verificar a persistência.
