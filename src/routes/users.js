import express from 'express';
import { createUsersController } from '../controllers/users.js';
import { requireJson, validateUser, validateUserId } from '../middlewares/validate-user.js';

export function createUsersRouter(users) {
  const router = express.Router();
  const controller = createUsersController(users);
  const parseJson = express.json({ limit: '16kb' });
  const validateCompleteUser = validateUser();
  router.param('id', validateUserId);

  router.get('/', controller.list);
  router.post('/', requireJson, parseJson, validateCompleteUser, controller.create);
  router.get('/:id', controller.get);
  router.put('/:id', requireJson, parseJson, validateCompleteUser, controller.update);
  router.patch('/:id', requireJson, parseJson, validateUser({ partial: true }), controller.update);
  router.delete('/:id', controller.remove);
  return router;
}
