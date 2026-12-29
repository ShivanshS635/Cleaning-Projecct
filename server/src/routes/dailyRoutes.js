import { Router } from 'express';
import { listDaily, exportDaily, createDaily, updateDaily, deleteDaily } from '../controllers/dailyController.js';
const router = Router();
router.get('/export', exportDaily);
router.get('/', listDaily);
router.post('/', createDaily);
router.put('/:id', updateDaily);
router.delete('/:id', deleteDaily);
export default router;