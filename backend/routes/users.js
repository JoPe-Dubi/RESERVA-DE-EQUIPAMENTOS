const express = require('express');
const User = require('../models/User');
const AuthController = require('../controllers/authController');
const { validateUser } = require('../../middleware/validation/userValidator');

const router = express.Router();

// Middleware de autenticação para todas as rotas
router.use(AuthController.verifyToken);

// Listar todos os usuários (apenas admin)
router.get('/', AuthController.requireAdmin, async (req, res) => {
    try {
        const filters = {
            role: req.query.role,
            search: req.query.search
        };
        
        // Remover filtros vazios
        Object.keys(filters).forEach(key => {
            if (!filters[key]) delete filters[key];
        });
        
        const users = req.query.stats === 'true' 
            ? await User.findWithReservationStats(filters)
            : await User.findAll(filters);
        
        res.json({
            success: true,
            data: users,
            count: users.length
        });
    } catch (error) {
        console.error('Erro ao buscar usuários:', error);
        res.status(500).json({
            success: false,
            message: 'Erro interno do servidor',
            error: error.message
        });
    }
});

// Buscar usuário por ID (apenas admin)
router.get('/:id', AuthController.requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findById(id);
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'Usuário não encontrado'
            });
        }
        
        res.json({
            success: true,
            data: user
        });
    } catch (error) {
        console.error('Erro ao buscar usuário:', error);
        res.status(500).json({
            success: false,
            message: 'Erro interno do servidor',
            error: error.message
        });
    }
});

// Atualizar usuário (apenas admin)
router.put('/:id', AuthController.requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        
        // Verificar se o usuário existe
        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'Usuário não encontrado'
            });
        }
        
        // Validar dados (parcial)
        const validationResult = validateUser(req.body, true);
        if (!validationResult.isValid) {
            return res.status(400).json({
                success: false,
                message: 'Dados inválidos',
                errors: validationResult.errors
            });
        }
        
        // Verificar se o email já existe (se está sendo alterado)
        if (req.body.email && req.body.email !== user.email) {
            const emailExists = await User.emailExists(req.body.email, id);
            if (emailExists) {
                return res.status(409).json({
                    success: false,
                    message: 'Email já está em uso'
                });
            }
        }
        
        const updatedUser = await User.update(id, req.body);
        
        res.json({
            success: true,
            message: 'Usuário atualizado com sucesso',
            data: updatedUser
        });
    } catch (error) {
        console.error('Erro ao atualizar usuário:', error);
        res.status(500).json({
            success: false,
            message: 'Erro interno do servidor',
            error: error.message
        });
    }
});

// Deletar usuário (apenas admin)
router.delete('/:id', AuthController.requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        
        // Verificar se o usuário existe
        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'Usuário não encontrado'
            });
        }
        
        // Não permitir que o admin delete a si mesmo
        if (parseInt(id) === req.user.id) {
            return res.status(400).json({
                success: false,
                message: 'Você não pode deletar sua própria conta'
            });
        }
        
        const result = await User.delete(id);
        
        res.json({
            success: true,
            message: 'Usuário deletado com sucesso',
            data: result
        });
    } catch (error) {
        console.error('Erro ao deletar usuário:', error);
        
        if (error.message.includes('reservas ativas')) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }
        
        res.status(500).json({
            success: false,
            message: 'Erro interno do servidor',
            error: error.message
        });
    }
});

// Obter estatísticas de usuários por role (apenas admin)
router.get('/stats/roles', AuthController.requireAdmin, async (req, res) => {
    try {
        const stats = await User.countByRole();
        
        res.json({
            success: true,
            data: stats
        });
    } catch (error) {
        console.error('Erro ao obter estatísticas:', error);
        res.status(500).json({
            success: false,
            message: 'Erro interno do servidor',
            error: error.message
        });
    }
});

module.exports = router;