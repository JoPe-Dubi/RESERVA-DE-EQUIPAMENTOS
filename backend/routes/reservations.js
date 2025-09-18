const express = require('express');
const ReservationController = require('../controllers/reservationController');
const AuthController = require('../controllers/authController');

const router = express.Router();

// Middleware de autenticação para todas as rotas
router.use(AuthController.verifyToken);

// Rotas para usuários autenticados
router.get('/my-reservations', ReservationController.getUserReservations);
router.post('/', ReservationController.createReservation);
router.get('/availability', ReservationController.checkAvailability);

// Rotas administrativas e de visualização geral
router.get('/', ReservationController.getAllReservations);
router.get('/:id', ReservationController.getReservationById);
router.patch('/:id/status', ReservationController.updateReservationStatus);
router.delete('/:id', ReservationController.deleteReservation);

module.exports = router;