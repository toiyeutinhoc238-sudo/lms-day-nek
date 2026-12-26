import { Router } from 'express';

import { serveFile } from '../controllers/file.controllers.js';

const router = Router();

/**
 * @route GET /files/:id
 * @description A picture or lecture video kept in the database
 */
router.get('/:id', serveFile);

export default router;
