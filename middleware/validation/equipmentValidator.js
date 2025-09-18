// Validador para dados de equipamentos

function validateEquipmentType(type) {
    const validTypes = ['notebook', 'ipad', 'projetor', 'camera', 'microfone', 'tablet', 'chromebook'];
    return validTypes.includes(type.toLowerCase());
}

function validateEquipment(data, isPartial = false) {
    const errors = [];
    
    // Validar nome
    if (!isPartial || data.name !== undefined) {
        if (!data.name) {
            errors.push('Nome do equipamento é obrigatório');
        } else if (typeof data.name !== 'string' || data.name.trim().length === 0) {
            errors.push('Nome deve ser um texto válido');
        } else if (data.name.length < 2) {
            errors.push('Nome deve ter pelo menos 2 caracteres');
        } else if (data.name.length > 100) {
            errors.push('Nome deve ter no máximo 100 caracteres');
        }
    }
    
    // Validar tipo
    if (!isPartial || data.type !== undefined) {
        if (!data.type) {
            errors.push('Tipo do equipamento é obrigatório');
        } else if (!validateEquipmentType(data.type)) {
            errors.push('Tipo deve ser um dos seguintes: notebook, ipad, projetor, camera, microfone, tablet, chromebook');
        }
    }
    
    // Validar quantidade
    if (!isPartial || data.quantity !== undefined) {
        if (data.quantity === undefined || data.quantity === null) {
            errors.push('Quantidade é obrigatória');
        } else if (!Number.isInteger(data.quantity) || data.quantity <= 0) {
            errors.push('Quantidade deve ser um número inteiro positivo');
        } else if (data.quantity > 1000) {
            errors.push('Quantidade deve ser no máximo 1000');
        }
    }
    
    // Validar disponibilidade (opcional, padrão true)
    if (data.available !== undefined) {
        if (typeof data.available !== 'boolean') {
            errors.push('Disponibilidade deve ser verdadeiro ou falso');
        }
    }
    
    // Validar descrição (opcional)
    if (data.description !== undefined) {
        if (data.description && typeof data.description !== 'string') {
            errors.push('Descrição deve ser um texto');
        } else if (data.description && data.description.length > 500) {
            errors.push('Descrição deve ter no máximo 500 caracteres');
        }
    }
    
    // Validar localização padrão (opcional)
    if (data.default_location !== undefined) {
        if (data.default_location && typeof data.default_location !== 'string') {
            errors.push('Localização padrão deve ser um texto');
        } else if (data.default_location && data.default_location.length > 100) {
            errors.push('Localização padrão deve ter no máximo 100 caracteres');
        }
    }
    
    // Validar modelo (opcional)
    if (data.model !== undefined) {
        if (data.model && typeof data.model !== 'string') {
            errors.push('Modelo deve ser um texto');
        } else if (data.model && data.model.length > 100) {
            errors.push('Modelo deve ter no máximo 100 caracteres');
        }
    }
    
    // Validar número de série (opcional)
    if (data.serial_number !== undefined) {
        if (data.serial_number && typeof data.serial_number !== 'string') {
            errors.push('Número de série deve ser um texto');
        } else if (data.serial_number && data.serial_number.length > 100) {
            errors.push('Número de série deve ter no máximo 100 caracteres');
        }
    }
    
    return {
        isValid: errors.length === 0,
        errors
    };
}

function validateEquipmentUpdate(data) {
    return validateEquipment(data, true);
}

function validateAvailabilityUpdate(data) {
    const errors = [];
    
    if (data.available === undefined || data.available === null) {
        errors.push('Campo disponibilidade é obrigatório');
    } else if (typeof data.available !== 'boolean') {
        errors.push('Disponibilidade deve ser verdadeiro ou falso');
    }
    
    return {
        isValid: errors.length === 0,
        errors
    };
}

function validateEquipmentNumbers(numbers) {
    if (!Array.isArray(numbers)) {
        return {
            isValid: false,
            errors: ['Números dos equipamentos devem ser um array']
        };
    }
    
    if (numbers.length === 0) {
        return {
            isValid: false,
            errors: ['Pelo menos um número de equipamento deve ser fornecido']
        };
    }
    
    const errors = [];
    
    numbers.forEach((num, index) => {
        if (!Number.isInteger(num) || num <= 0) {
            errors.push(`Número do equipamento na posição ${index + 1} deve ser um número inteiro positivo`);
        }
    });
    
    // Verificar duplicatas
    const uniqueNumbers = [...new Set(numbers)];
    if (uniqueNumbers.length !== numbers.length) {
        errors.push('Números dos equipamentos não podem ser duplicados');
    }
    
    return {
        isValid: errors.length === 0,
        errors
    };
}

function validateEquipmentFilters(filters) {
    const errors = [];
    
    // Validar tipo (se fornecido)
    if (filters.type && !validateEquipmentType(filters.type)) {
        errors.push('Tipo de filtro inválido');
    }
    
    // Validar disponibilidade (se fornecido)
    if (filters.available !== undefined) {
        const availableStr = filters.available.toString().toLowerCase();
        if (!['true', 'false'].includes(availableStr)) {
            errors.push('Filtro de disponibilidade deve ser true ou false');
        }
    }
    
    // Validar busca (se fornecido)
    if (filters.search && typeof filters.search !== 'string') {
        errors.push('Termo de busca deve ser um texto');
    }
    
    return {
        isValid: errors.length === 0,
        errors
    };
}

module.exports = {
    validateEquipment,
    validateEquipmentUpdate,
    validateAvailabilityUpdate,
    validateEquipmentNumbers,
    validateEquipmentFilters,
    validateEquipmentType
};