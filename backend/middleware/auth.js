const jwt = require('jsonwebtoken');
const { getUserById } = require('../database/queries/userQueries');

/**
 * Middleware to verify JWT token
 */
const verifyToken = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        
        if (!authHeader) {
            return res.status(401).json({
                error: 'Token de acesso requerido',
                code: 'NO_TOKEN'
            });
        }
        
        const token = authHeader.startsWith('Bearer ') 
            ? authHeader.slice(7) 
            : authHeader;
        
        if (!token) {
            return res.status(401).json({
                error: 'Token inválido',
                code: 'INVALID_TOKEN_FORMAT'
            });
        }
        
        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
        
        // Get user from database
        const user = await getUserById(decoded.userId);
        
        if (!user) {
            return res.status(401).json({
                error: 'Usuário não encontrado',
                code: 'USER_NOT_FOUND'
            });
        }
        
        if (!user.active) {
            return res.status(401).json({
                error: 'Usuário inativo',
                code: 'USER_INACTIVE'
            });
        }
        
        // Add user info to request
        req.user = {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            department: user.department
        };
        
        next();
        
    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                error: 'Token inválido',
                code: 'INVALID_TOKEN'
            });
        }
        
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                error: 'Token expirado',
                code: 'TOKEN_EXPIRED'
            });
        }
        
        console.error('Auth middleware error:', error);
        return res.status(500).json({
            error: 'Erro interno do servidor',
            code: 'INTERNAL_ERROR'
        });
    }
};

/**
 * Middleware to verify admin role
 */
const verifyAdmin = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            error: 'Usuário não autenticado',
            code: 'NOT_AUTHENTICATED'
        });
    }
    
    if (req.user.role !== 'admin') {
        return res.status(403).json({
            error: 'Acesso negado. Privilégios de administrador requeridos.',
            code: 'ADMIN_REQUIRED'
        });
    }
    
    next();
};

/**
 * Middleware to verify user can access resource
 */
const verifyResourceAccess = (req, res, next) => {
    const { userId } = req.params;
    
    // Admin can access any resource
    if (req.user.role === 'admin') {
        return next();
    }
    
    // User can only access their own resources
    if (userId && userId !== req.user.id.toString()) {
        return res.status(403).json({
            error: 'Acesso negado. Você só pode acessar seus próprios recursos.',
            code: 'RESOURCE_ACCESS_DENIED'
        });
    }
    
    next();
};

/**
 * Generate JWT token
 */
const generateToken = (user) => {
    const payload = {
        userId: user.id,
        email: user.email,
        role: user.role
    };
    
    return jwt.sign(
        payload,
        process.env.JWT_SECRET || 'your-secret-key',
        { 
            expiresIn: process.env.JWT_EXPIRES_IN || '24h',
            issuer: 'equipment-reservation-system'
        }
    );
};

/**
 * Verify token without middleware (for utilities)
 */
const verifyTokenSync = (token) => {
    try {
        return jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    } catch (error) {
        return null;
    }
};

module.exports = {
    verifyToken,
    verifyAdmin,
    verifyResourceAccess,
    generateToken,
    verifyTokenSync
};