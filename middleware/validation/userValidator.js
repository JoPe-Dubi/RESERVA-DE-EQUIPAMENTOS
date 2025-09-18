// Validador para dados de usuários

function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function validatePassword(password) {
    // Mínimo 6 caracteres
    return password && password.length >= 6;
}

function validateRole(role) {
    const validRoles = ['user', 'admin'];
    return validRoles.includes(role);
}

function validateUser(data, isPartial = false) {
    const errors = [];
    
    // Validar nome
    if (!isPartial || data.name !== undefined) {
        if (!data.name) {
            errors.push('Nome é obrigatório');
        } else if (typeof data.name !== 'string' || data.name.trim().length === 0) {
            errors.push('Nome deve ser um texto válido');
        } else if (data.name.length < 2) {
            errors.push('Nome deve ter pelo menos 2 caracteres');
        } else if (data.name.length > 100) {
            errors.push('Nome deve ter no máximo 100 caracteres');
        }
    }
    
    // Validar email
    if (!isPartial || data.email !== undefined) {
        if (!data.email) {
            errors.push('Email é obrigatório');
        } else if (!validateEmail(data.email)) {
            errors.push('Email deve ter um formato válido');
        } else if (data.email.length > 255) {
            errors.push('Email deve ter no máximo 255 caracteres');
        }
    }
    
    // Validar senha (apenas para criação ou se fornecida)
    if (!isPartial || data.password !== undefined) {
        if (!isPartial && !data.password) {
            errors.push('Senha é obrigatória');
        } else if (data.password && !validatePassword(data.password)) {
            errors.push('Senha deve ter pelo menos 6 caracteres');
        }
    }
    
    // Validar role
    if (!isPartial || data.role !== undefined) {
        if (!data.role) {
            errors.push('Role é obrigatório');
        } else if (!validateRole(data.role)) {
            errors.push('Role deve ser "user" ou "admin"');
        }
    }
    
    return {
        isValid: errors.length === 0,
        errors
    };
}

function validateUserUpdate(data) {
    return validateUser(data, true);
}

function validateUserFilters(filters) {
    const errors = [];
    
    // Validar role (se fornecido)
    if (filters.role && !validateRole(filters.role)) {
        errors.push('Filtro de role inválido. Deve ser "user" ou "admin"');
    }
    
    // Validar busca (se fornecido)
    if (filters.search && typeof filters.search !== 'string') {
        errors.push('Termo de busca deve ser um texto');
    }
    
    // Validar stats (se fornecido)
    if (filters.stats !== undefined) {
        const statsStr = filters.stats.toString().toLowerCase();
        if (!['true', 'false'].includes(statsStr)) {
            errors.push('Parâmetro stats deve ser true ou false');
        }
    }
    
    return {
        isValid: errors.length === 0,
        errors
    };
}

function validateProfileUpdate(data) {
    const errors = [];
    
    // Validar nome (se fornecido)
    if (data.name !== undefined) {
        if (!data.name || typeof data.name !== 'string' || data.name.trim().length === 0) {
            errors.push('Nome deve ser um texto válido');
        } else if (data.name.length < 2) {
            errors.push('Nome deve ter pelo menos 2 caracteres');
        } else if (data.name.length > 100) {
            errors.push('Nome deve ter no máximo 100 caracteres');
        }
    }
    
    // Validar email (se fornecido)
    if (data.email !== undefined) {
        if (!data.email || !validateEmail(data.email)) {
            errors.push('Email deve ter um formato válido');
        } else if (data.email.length > 255) {
            errors.push('Email deve ter no máximo 255 caracteres');
        }
    }
    
    // Validar senhas (se fornecidas)
    if (data.newPassword !== undefined) {
        if (!data.currentPassword) {
            errors.push('Senha atual é obrigatória para alterar a senha');
        }
        
        if (!validatePassword(data.newPassword)) {
            errors.push('Nova senha deve ter pelo menos 6 caracteres');
        }
        
        if (data.currentPassword && data.newPassword && data.currentPassword === data.newPassword) {
            errors.push('A nova senha deve ser diferente da senha atual');
        }
    }
    
    // Se currentPassword foi fornecida, newPassword também deve ser
    if (data.currentPassword && !data.newPassword) {
        errors.push('Nova senha é obrigatória quando senha atual é fornecida');
    }
    
    return {
        isValid: errors.length === 0,
        errors
    };
}

function validateUserCreation(data) {
    const errors = [];
    
    // Usar validação completa para criação
    const baseValidation = validateUser(data, false);
    errors.push(...baseValidation.errors);
    
    // Validações adicionais específicas para criação
    if (data.confirmPassword) {
        if (data.password !== data.confirmPassword) {
            errors.push('Confirmação de senha deve ser igual à senha');
        }
    }
    
    return {
        isValid: errors.length === 0,
        errors
    };
}

function validateUserDeletion(userId, currentUserId, userRole) {
    const errors = [];
    
    // Verificar se o ID é válido
    if (!userId || !Number.isInteger(parseInt(userId)) || parseInt(userId) <= 0) {
        errors.push('ID do usuário inválido');
    }
    
    // Verificar se não está tentando deletar a si mesmo
    if (parseInt(userId) === parseInt(currentUserId)) {
        errors.push('Você não pode deletar sua própria conta');
    }
    
    // Verificar permissões
    if (userRole !== 'admin') {
        errors.push('Apenas administradores podem deletar usuários');
    }
    
    return {
        isValid: errors.length === 0,
        errors
    };
}

module.exports = {
    validateUser,
    validateUserUpdate,
    validateUserFilters,
    validateProfileUpdate,
    validateUserCreation,
    validateUserDeletion,
    validateEmail,
    validatePassword,
    validateRole
};