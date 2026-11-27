import { validate as validateUuid, version as uuidVersion } from 'uuid';
import { ApiError } from './errors.js';

const fields = { first_name: 100, last_name: 100, email: 254 };
const emailPattern = /^[A-Z0-9_+%!-]+(?:\.[A-Z0-9_+%!-]+)*@(?:[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?\.)+[A-Z]{2,63}$/i;
const controlCharacters = /\p{Cc}/u;

export function validateUserId(req, _res, next, id) {
  if (!validateUuid(id) || uuidVersion(id) !== 4) {
    throw new ApiError(400, 'O ID deve ser um UUID v4.');
  }
  req.userId = id.toLowerCase();
  next();
}

export function requireJson(req, _res, next) {
  if (req.headers['content-type'] && req.is('application/json') === false) {
    throw new ApiError(415, 'Use Content-Type: application/json.');
  }
  next();
}

export function validateUser({ partial = false } = {}) {
  return (req, _res, next) => {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new ApiError(400, 'Envie um objeto JSON.');
    }

    const keys = Object.keys(body);
    if (keys.length === 0 || keys.some((field) => !Object.hasOwn(fields, field))) {
      throw new ApiError(400, 'Envie os campos first_name, last_name ou email.');
    }
    if (!partial && keys.length !== Object.keys(fields).length) {
      throw new ApiError(400, 'Os campos first_name, last_name e email são obrigatórios.');
    }

    const validated = {};
    for (const field of keys) {
      const value = typeof body[field] === 'string' ? body[field].trim() : '';
      if (!value || [...value].length > fields[field] || controlCharacters.test(value)) {
        throw new ApiError(400, `O campo ${field} deve conter entre 1 e ${fields[field]} caracteres válidos.`);
      }
      if (field === 'email' && !emailPattern.test(value)) {
        throw new ApiError(400, 'Informe um e-mail válido.');
      }
      validated[field] = value;
    }

    req.validatedUser = validated;
    next();
  };
}
