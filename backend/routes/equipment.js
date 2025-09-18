const express = require('express');
const EquipmentController = require('../controllers/equipmentController');
const AuthController = require('../controllers/authController');

const router = express.Router();

// Middleware de autenticação para todas as rotas
router.use(AuthController.verifyToken);

// Rotas públicas (usuários autenticados)
router.get('/', EquipmentController.getAllEquipment);
router.get('/available', EquipmentController.getAvailableEquipment);
router.get('/types', EquipmentController.getEquipmentTypes);
router.get('/:id', EquipmentController.getEquipmentById);
router.get('/type/:type', EquipmentController.getEquipmentByType);
router.get('/:id/availability', EquipmentController.checkAvailability);
router.get('/:id/stats', EquipmentController.getUsageStats);

// Rotas administrativas (apenas admin)
router.post('/', AuthController.requireAdmin, EquipmentController.createEquipment);
router.put('/:id', AuthController.requireAdmin, EquipmentController.updateEquipment);
router.patch('/:id/availability', AuthController.requireAdmin, EquipmentController.updateAvailability);
router.delete('/:id', AuthController.requireAdmin, EquipmentController.deleteEquipment);

module.exports = router;