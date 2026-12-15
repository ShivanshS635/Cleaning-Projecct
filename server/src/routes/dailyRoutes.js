import { Router } from 'express';
import { listDaily, createDaily, updateDaily, deleteDaily } from '../controllers/dailyController.js';
const router = Router();
router.get('/', listDaily);
router.post('/', createDaily);
router.put('/:id', updateDaily);
router.delete('/:id', deleteDaily);
export default router;
