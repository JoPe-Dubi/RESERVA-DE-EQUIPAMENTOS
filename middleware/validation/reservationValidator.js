// Validador para dados de reservas

function validateDate(dateString) {
    const date = new Date(dateString);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    return date instanceof Date && !isNaN(date) && date >= today;
}

function validateTime(timeString) {
    const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
    return timeRegex.test(timeString);
}

function validateTimeRange(startTime, endTime) {
    if (!validateTime(startTime) || !validateTime(endTime)) {
        return false;
    }
    
    const start = new Date(`2000-01-01 ${startTime}`);
    const end = new Date(`2000-01-01 ${endTime}`);
    
    return end > start;
}

function validateEquipmentNumbers(numbers) {
    if (!Array.isArray(numbers)) {
        return false;
    }
    
    if (numbers.length === 0) {
        return false;
    }
    
    // Verificar se todos são números positivos
    return numbers.every(num => Number.isInteger(num) && num > 0);
}

function validateReservation(data, isPartial = false) {
    const errors = [];
    
    // Validar equipamento
    if (!isPartial || data.equipment_id !== undefined) {
        if (!data.equipment_id) {
            errors.push('ID do equipamento é obrigatório');
        } else if (!Number.isInteger(data.equipment_id) || data.equipment_id <= 0) {
            errors.push('ID do equipamento deve ser um número positivo');
        }
    }
    
    // Validar números dos equipamentos
    if (!isPartial || data.equipment_numbers !== undefined) {
        if (!data.equipment_numbers) {
            errors.push('Números dos equipamentos são obrigatórios');
        } else if (!validateEquipmentNumbers(data.equipment_numbers)) {
            errors.push('Números dos equipamentos devem ser um array de números positivos');
        }
    }
    
    // Validar data
    if (!isPartial || data.date !== undefined) {
        if (!data.date) {
            errors.push('Data é obrigatória');
        } else if (!validateDate(data.date)) {
            errors.push('Data deve ser válida e não pode ser no passado');
        }
    }
    
    // Validar horários
    if (!isPartial || (data.start_time !== undefined || data.end_time !== undefined)) {
        if (!data.start_time) {
            errors.push('Horário de início é obrigatório');
        }
        
        if (!data.end_time) {
            errors.push('Horário de fim é obrigatório');
        }
        
        if (data.start_time && data.end_time) {
            if (!validateTimeRange(data.start_time, data.end_time)) {
                errors.push('Horário de fim deve ser posterior ao horário de início');
            }
            
            // Validar duração mínima (30 minutos)
            const start = new Date(`2000-01-01 ${data.start_time}`);
            const end = new Date(`2000-01-01 ${data.end_time}`);
            const diffMinutes = (end - start) / (1000 * 60);
            
            if (diffMinutes < 30) {
                errors.push('A reserva deve ter duração mínima de 30 minutos');
            }
            
            // Validar duração máxima (8 horas)
            if (diffMinutes > 480) {
                errors.push('A reserva deve ter duração máxima de 8 horas');
            }
        }
    }
    
    // Validar localização
    if (!isPartial || data.location !== undefined) {
        if (!data.location) {
            errors.push('Localização é obrigatória');
        } else if (typeof data.location !== 'string' || data.location.trim().length === 0) {
            errors.push('Localização deve ser um texto válido');
        } else if (data.location.length > 100) {
            errors.push('Localização deve ter no máximo 100 caracteres');
        }
    }
    
    // Validar curso
    if (!isPartial || data.course !== undefined) {
        if (!data.course) {
            errors.push('Curso é obrigatório');
        } else if (typeof data.course !== 'string' || data.course.trim().length === 0) {
            errors.push('Curso deve ser um texto válido');
        } else if (data.course.length > 100) {
            errors.push('Curso deve ter no máximo 100 caracteres');
        }
    }
    
    // Validar solicitante
    if (!isPartial || data.requester !== undefined) {
        if (!data.requester) {
            errors.push('Solicitante é obrigatório');
        } else if (typeof data.requester !== 'string' || data.requester.trim().length === 0) {
            errors.push('Solicitante deve ser um texto válido');
        } else if (data.requester.length > 100) {
            errors.push('Solicitante deve ter no máximo 100 caracteres');
        }
    }
    
    // Validar observações (opcional)
    if (data.observations !== undefined) {
        if (data.observations && typeof data.observations !== 'string') {
            errors.push('Observações devem ser um texto');
        } else if (data.observations && data.observations.length > 500) {
            errors.push('Observações devem ter no máximo 500 caracteres');
        }
    }
    
    // Validar status (se fornecido)
    if (data.status !== undefined) {
        const validStatuses = ['pending', 'approved', 'rejected', 'borrowed', 'returned', 'cancelled'];
        if (!validStatuses.includes(data.status)) {
            errors.push(`Status deve ser um dos seguintes: ${validStatuses.join(', ')}`);
        }
    }
    
    return {
        isValid: errors.length === 0,
        errors
    };
}

function validateReservationStatus(status) {
    const validStatuses = ['pending', 'approved', 'rejected', 'borrowed', 'returned', 'cancelled'];
    
    if (!status) {
        return {
            isValid: false,
            errors: ['Status é obrigatório']
        };
    }
    
    if (!validStatuses.includes(status)) {
        return {
            isValid: false,
            errors: [`Status deve ser um dos seguintes: ${validStatuses.join(', ')}`]
        };
    }
    
    return {
        isValid: true,
        errors: []
    };
}

function validateAvailabilityCheck(data) {
    const errors = [];
    
    if (!data.equipment_id) {
        errors.push('ID do equipamento é obrigatório');
    } else if (!Number.isInteger(parseInt(data.equipment_id)) || parseInt(data.equipment_id) <= 0) {
        errors.push('ID do equipamento deve ser um número positivo');
    }
    
    if (!data.equipment_numbers) {
        errors.push('Números dos equipamentos são obrigatórios');
    }
    
    if (!data.date) {
        errors.push('Data é obrigatória');
    } else if (!validateDate(data.date)) {
        errors.push('Data deve ser válida e não pode ser no passado');
    }
    
    if (!data.start_time) {
        errors.push('Horário de início é obrigatório');
    }
    
    if (!data.end_time) {
        errors.push('Horário de fim é obrigatório');
    }
    
    if (data.start_time && data.end_time && !validateTimeRange(data.start_time, data.end_time)) {
        errors.push('Horário de fim deve ser posterior ao horário de início');
    }
    
    return {
        isValid: errors.length === 0,
        errors
    };
}

module.exports = {
    validateReservation,
    validateReservationStatus,
    validateAvailabilityCheck,
    validateDate,
    validateTime,
    validateTimeRange,
    validateEquipmentNumbers
};