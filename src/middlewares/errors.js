export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const parserErrors = new Map([
  ['entity.parse.failed', [400, 'O corpo da requisição contém JSON inválido.']],
  ['entity.too.large', [413, 'O corpo da requisição excede 16 KiB.']],
  ['charset.unsupported', [415, 'Codificação de caracteres não suportada.']],
  ['encoding.unsupported', [415, 'Codificação do corpo da requisição não suportada.']],
  ['request.size.invalid', [400, 'O tamanho do corpo da requisição é inválido.']]
]);

export function handleError(error, _req, res, next) {
  if (res.headersSent) return next(error);
  if (error instanceof ApiError) {
    return res.status(error.status).json({ error: error.message });
  }
  const parserError = parserErrors.get(error.type);
  if (parserError) {
    const [status, message] = parserError;
    return res.status(status).json({ error: message });
  }
  if (error instanceof URIError && error.status === 400) {
    return res.status(400).json({ error: 'O caminho da requisição contém uma codificação inválida.' });
  }

  console.error('Erro interno ao processar uma requisição.', error.code ?? error.name);
  return res.status(500).json({ error: 'Erro interno do servidor.' });
}
