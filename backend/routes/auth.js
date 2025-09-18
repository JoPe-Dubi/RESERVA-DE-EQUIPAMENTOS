const express = require('express');
const AuthController = require('../controllers/authController');

const router = express.Router();

// Rotas públicas (não requerem autenticação)
router.post('/login', AuthController.login);
router.post('/register', AuthController.register);

// Rotas protegidas (requerem autenticação)
router.use(AuthController.verifyToken);

// Perfil do usuário
router.get('/profile', AuthController.getProfile);
router.put('/profile', AuthController.updateProfile);

// Logout
router.post('/logout', AuthController.logout);

module.exports = router;