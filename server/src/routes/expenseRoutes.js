import { Router } from 'express';
import { listExpenses, exportExpenses, createExpense, updateExpense, deleteExpense } from '../controllers/expenseController.js';
const router = Router();
router.get('/export', exportExpenses);
router.get('/', listExpenses);
router.post('/', createExpense);
router.put('/:id', updateExpense);
router.delete('/:id', deleteExpense);
export default router;