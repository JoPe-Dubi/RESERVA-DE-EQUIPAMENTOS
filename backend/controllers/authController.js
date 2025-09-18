const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { validateLogin, validateRegister } = require('../../middleware/validation/authValidator');

class AuthController {
    // Login do usuário
    static async login(req, res) {
        try {
            // Validar dados de entrada
            const validationResult = validateLogin(req.body);
            if (!validationResult.isValid) {
                return res.status(400).json({
                    success: false,
                    message: 'Dados inválidos',
                    errors: validationResult.errors
                });
            }

            const { email, password } = req.body;

            // Buscar usuário por email
            const user = await User.findByEmail(email);
            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: 'Email ou senha inválidos'
                });
            }

            // Verificar senha
            const isPasswordValid = await bcrypt.compare(password, user.password);
            if (!isPasswordValid) {
                return res.status(401).json({
                    success: false,
                    message: 'Email ou senha inválidos'
                });
            }

            // Gerar token JWT
            const token = jwt.sign(
                { 
                    id: user.id, 
                    email: user.email, 
                    role: user.role 
                },
                process.env.JWT_SECRET || 'your-secret-key',
                { expiresIn: '24h' }
            );

            // Remover senha da resposta
            const { password: _, ...userWithoutPassword } = user;

            res.json({
                success: true,
                message: 'Login realizado com sucesso',
                data: {
                    user: userWithoutPassword,
                    token
                }
            });
        } catch (error) {
            console.error('Erro no login:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                error: error.message
            });
        }
    }

    // Registro de novo usuário
    static async register(req, res) {
        try {
            // Validar dados de entrada
            const validationResult = validateRegister(req.body);
            if (!validationResult.isValid) {
                return res.status(400).json({
                    success: false,
                    message: 'Dados inválidos',
                    errors: validationResult.errors
                });
            }

            const { name, email, password, role = 'user' } = req.body;

            // Verificar se o email já existe
            const existingUser = await User.findByEmail(email);
            if (existingUser) {
                return res.status(409).json({
                    success: false,
                    message: 'Email já está em uso'
                });
            }

            // Hash da senha
            const saltRounds = 10;
            const hashedPassword = await bcrypt.hash(password, saltRounds);

            // Criar usuário
            const userData = {
                name,
                email,
                password: hashedPassword,
                role
            };

            const newUser = await User.create(userData);

            // Gerar token JWT
            const token = jwt.sign(
                { 
                    id: newUser.id, 
                    email: newUser.email, 
                    role: newUser.role 
                },
                process.env.JWT_SECRET || 'your-secret-key',
                { expiresIn: '24h' }
            );

            // Remover senha da resposta
            const { password: _, ...userWithoutPassword } = newUser;

            res.status(201).json({
                success: true,
                message: 'Usuário criado com sucesso',
                data: {
                    user: userWithoutPassword,
                    token
                }
            });
        } catch (error) {
            console.error('Erro no registro:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                error: error.message
            });
        }
    }

    // Verificar token (middleware de autenticação)
    static async verifyToken(req, res, next) {
        try {
            const authHeader = req.headers.authorization;
            
            if (!authHeader) {
                return res.status(401).json({
                    success: false,
                    message: 'Token de acesso requerido'
                });
            }

            const token = authHeader.split(' ')[1]; // Bearer TOKEN
            
            if (!token) {
                return res.status(401).json({
                    success: false,
                    message: 'Token de acesso inválido'
                });
            }

            // Verificar e decodificar token
            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
            
            // Buscar usuário atual
            const user = await User.findById(decoded.id);
            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: 'Usuário não encontrado'
                });
            }

            // Adicionar usuário à requisição
            req.user = {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            };

            next();
        } catch (error) {
            if (error.name === 'JsonWebTokenError') {
                return res.status(401).json({
                    success: false,
                    message: 'Token inválido'
                });
            }
            
            if (error.name === 'TokenExpiredError') {
                return res.status(401).json({
                    success: false,
                    message: 'Token expirado'
                });
            }

            console.error('Erro na verificação do token:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                error: error.message
            });
        }
    }

    // Middleware para verificar se é admin
    static requireAdmin(req, res, next) {
        if (req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Acesso negado. Privilégios de administrador requeridos.'
            });
        }
        next();
    }

    // Obter perfil do usuário logado
    static async getProfile(req, res) {
        try {
            const user = await User.findById(req.user.id);
            
            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'Usuário não encontrado'
                });
            }

            // Remover senha da resposta
            const { password: _, ...userWithoutPassword } = user;

            res.json({
                success: true,
                data: userWithoutPassword
            });
        } catch (error) {
            console.error('Erro ao obter perfil:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                error: error.message
            });
        }
    }

    // Atualizar perfil do usuário
    static async updateProfile(req, res) {
        try {
            const userId = req.user.id;
            const { name, email, currentPassword, newPassword } = req.body;

            // Buscar usuário atual
            const user = await User.findById(userId);
            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'Usuário não encontrado'
                });
            }

            const updateData = {};

            // Atualizar nome se fornecido
            if (name && name !== user.name) {
                updateData.name = name;
            }

            // Atualizar email se fornecido
            if (email && email !== user.email) {
                // Verificar se o novo email já existe
                const existingUser = await User.findByEmail(email);
                if (existingUser && existingUser.id !== userId) {
                    return res.status(409).json({
                        success: false,
                        message: 'Email já está em uso'
                    });
                }
                updateData.email = email;
            }

            // Atualizar senha se fornecida
            if (newPassword) {
                if (!currentPassword) {
                    return res.status(400).json({
                        success: false,
                        message: 'Senha atual é obrigatória para alterar a senha'
                    });
                }

                // Verificar senha atual
                const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
                if (!isCurrentPasswordValid) {
                    return res.status(400).json({
                        success: false,
                        message: 'Senha atual incorreta'
                    });
                }

                // Hash da nova senha
                const saltRounds = 10;
                updateData.password = await bcrypt.hash(newPassword, saltRounds);
            }

            // Se não há nada para atualizar
            if (Object.keys(updateData).length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Nenhum dado para atualizar'
                });
            }

            // Atualizar usuário
            const updatedUser = await User.update(userId, updateData);

            // Remover senha da resposta
            const { password: _, ...userWithoutPassword } = updatedUser;

            res.json({
                success: true,
                message: 'Perfil atualizado com sucesso',
                data: userWithoutPassword
            });
        } catch (error) {
            console.error('Erro ao atualizar perfil:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                error: error.message
            });
        }
    }

    // Logout (invalidar token - implementação simples)
    static async logout(req, res) {
        try {
            // Em uma implementação mais robusta, você manteria uma blacklist de tokens
            // Por enquanto, apenas retornamos sucesso
            res.json({
                success: true,
                message: 'Logout realizado com sucesso'
            });
        } catch (error) {
            console.error('Erro no logout:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                error: error.message
            });
        }
    }
}

module.exports = AuthController;