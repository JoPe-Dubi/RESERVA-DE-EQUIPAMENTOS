// Validador para dados de autenticação

function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function validatePassword(password) {
    // Mínimo 6 caracteres
    return password && password.length >= 6;
}

function validateLogin(data) {
    const errors = [];
    
    // Validar email
    if (!data.email) {
        errors.push('Email é obrigatório');
    } else if (!validateEmail(data.email)) {
        errors.push('Email deve ter um formato válido');
    }
    
    // Validar senha
    if (!data.password) {
        errors.push('Senha é obrigatória');
    }
    
    return {
        isValid: errors.length === 0,
        errors
    };
}

function validateRegister(data) {
    const errors = [];
    
    // Validar nome
    if (!data.name) {
        errors.push('Nome é obrigatório');
    } else if (data.name.length < 2) {
        errors.push('Nome deve ter pelo menos 2 caracteres');
    } else if (data.name.length > 100) {
        errors.push('Nome deve ter no máximo 100 caracteres');
    }
    
    // Validar email
    if (!data.email) {
        errors.push('Email é obrigatório');
    } else if (!validateEmail(data.email)) {
        errors.push('Email deve ter um formato válido');
    }
    
    // Validar senha
    if (!data.password) {
        errors.push('Senha é obrigatória');
    } else if (!validatePassword(data.password)) {
        errors.push('Senha deve ter pelo menos 6 caracteres');
    }
    
    // Validar role (se fornecido)
    if (data.role && !['user', 'admin'].includes(data.role)) {
        errors.push('Role deve ser "user" ou "admin"');
    }
    
    return {
        isValid: errors.length === 0,
        errors
    };
}

function validatePasswordChange(data) {
    const errors = [];
    
    // Validar senha atual
    if (!data.currentPassword) {
        errors.push('Senha atual é obrigatória');
    }
    
    // Validar nova senha
    if (!data.newPassword) {
        errors.push('Nova senha é obrigatória');
    } else if (!validatePassword(data.newPassword)) {
        errors.push('Nova senha deve ter pelo menos 6 caracteres');
    }
    
    // Verificar se as senhas são diferentes
    if (data.currentPassword && data.newPassword && data.currentPassword === data.newPassword) {
        errors.push('A nova senha deve ser diferente da senha atual');
    }
    
    return {
        isValid: errors.length === 0,
        errors
    };
}

module.exports = {
    validateLogin,
    validateRegister,
    validatePasswordChange,
    validateEmail,
    validatePassword
};