import { ApiError } from '../middlewares/errors.js';

export function createUsersController(users) {
  function requireUser(user) {
    if (!user) throw new ApiError(404, 'Usuário não encontrado.');
    return user;
  }

  return {
    list: (_req, res) => res.json(users.list()),
    get: (req, res) => res.json(requireUser(users.get(req.userId))),
    create: (req, res) => {
      const user = users.create(req.validatedUser);
      res.location(`/users/${user.id}`).status(201).json(user);
    },
    update: (req, res) => res.json(requireUser(users.update(req.userId, req.validatedUser))),
    remove: (req, res) => {
      requireUser(users.remove(req.userId));
      res.status(204).end();
    }
  };
}
