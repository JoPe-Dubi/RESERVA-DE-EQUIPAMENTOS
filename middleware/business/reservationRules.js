// Regras de negócio para reservas

const Equipment = require('../../backend/models/Equipment');
const Reservation = require('../../backend/models/Reservation');

// Configurações das regras de negócio
const BUSINESS_RULES = {
    // Horário de funcionamento
    WORKING_HOURS: {
        START: '07:00',
        END: '22:00'
    },
    
    // Antecedência mínima para reservas (em horas)
    MIN_ADVANCE_HOURS: 1,
    
    // Antecedência máxima para reservas (em dias)
    MAX_ADVANCE_DAYS: 30,
    
    // Duração mínima da reserva (em minutos)
    MIN_DURATION_MINUTES: 30,
    
    // Duração máxima da reserva (em minutos)
    MAX_DURATION_MINUTES: 480, // 8 horas
    
    // Máximo de reservas simultâneas por usuário
    MAX_SIMULTANEOUS_RESERVATIONS: 3,
    
    // Máximo de reservas por dia por usuário
    MAX_RESERVATIONS_PER_DAY: 2,
    
    // Dias da semana permitidos (0 = domingo, 6 = sábado)
    ALLOWED_WEEKDAYS: [1, 2, 3, 4, 5], // Segunda a sexta
    
    // Feriados (formato YYYY-MM-DD)
    HOLIDAYS: [
        // Adicionar feriados conforme necessário
    ]
};

function isWithinWorkingHours(startTime, endTime) {
    const start = new Date(`2000-01-01 ${startTime}`);
    const end = new Date(`2000-01-01 ${endTime}`);
    const workStart = new Date(`2000-01-01 ${BUSINESS_RULES.WORKING_HOURS.START}`);
    const workEnd = new Date(`2000-01-01 ${BUSINESS_RULES.WORKING_HOURS.END}`);
    
    return start >= workStart && end <= workEnd;
}

function isValidAdvanceTime(date, startTime) {
    const reservationDateTime = new Date(`${date} ${startTime}`);
    const now = new Date();
    const minAdvanceTime = new Date(now.getTime() + (BUSINESS_RULES.MIN_ADVANCE_HOURS * 60 * 60 * 1000));
    const maxAdvanceTime = new Date(now.getTime() + (BUSINESS_RULES.MAX_ADVANCE_DAYS * 24 * 60 * 60 * 1000));
    
    return reservationDateTime >= minAdvanceTime && reservationDateTime <= maxAdvanceTime;
}

function isValidDuration(startTime, endTime) {
    const start = new Date(`2000-01-01 ${startTime}`);
    const end = new Date(`2000-01-01 ${endTime}`);
    const durationMinutes = (end - start) / (1000 * 60);
    
    return durationMinutes >= BUSINESS_RULES.MIN_DURATION_MINUTES && 
           durationMinutes <= BUSINESS_RULES.MAX_DURATION_MINUTES;
}

function isAllowedWeekday(date) {
    const dateObj = new Date(date);
    const weekday = dateObj.getDay();
    
    return BUSINESS_RULES.ALLOWED_WEEKDAYS.includes(weekday);
}

function isHoliday(date) {
    return BUSINESS_RULES.HOLIDAYS.includes(date);
}

async function checkUserReservationLimits(userId, date, excludeReservationId = null) {
    const errors = [];
    
    try {
        // Verificar reservas simultâneas (status pending, approved, borrowed)
        const simultaneousReservations = await Reservation.findAll({
            user_id: userId,
            status: ['pending', 'approved', 'borrowed']
        });
        
        let activeCount = simultaneousReservations.length;
        if (excludeReservationId) {
            activeCount = simultaneousReservations.filter(r => r.id !== excludeReservationId).length;
        }
        
        if (activeCount >= BUSINESS_RULES.MAX_SIMULTANEOUS_RESERVATIONS) {
            errors.push(`Máximo de ${BUSINESS_RULES.MAX_SIMULTANEOUS_RESERVATIONS} reservas simultâneas permitidas`);
        }
        
        // Verificar reservas no mesmo dia
        const dayReservations = await Reservation.findAll({
            user_id: userId,
            date: date,
            status: ['pending', 'approved', 'borrowed', 'returned']
        });
        
        let dayCount = dayReservations.length;
        if (excludeReservationId) {
            dayCount = dayReservations.filter(r => r.id !== excludeReservationId).length;
        }
        
        if (dayCount >= BUSINESS_RULES.MAX_RESERVATIONS_PER_DAY) {
            errors.push(`Máximo de ${BUSINESS_RULES.MAX_RESERVATIONS_PER_DAY} reservas por dia permitidas`);
        }
        
    } catch (error) {
        console.error('Erro ao verificar limites do usuário:', error);
        errors.push('Erro ao verificar limites de reservas do usuário');
    }
    
    return errors;
}

async function checkEquipmentAvailability(equipmentId, equipmentNumbers, date, startTime, endTime, excludeReservationId = null) {
    const errors = [];
    
    try {
        // Verificar se o equipamento existe e está disponível
        const equipment = await Equipment.findById(equipmentId);
        if (!equipment) {
            errors.push('Equipamento não encontrado');
            return errors;
        }
        
        if (!equipment.available) {
            errors.push('Equipamento não está disponível para reservas');
        }
        
        // Verificar se os números solicitados existem
        const maxNumber = Math.max(...equipmentNumbers);
        if (maxNumber > equipment.quantity) {
            errors.push(`Número de equipamento ${maxNumber} não existe. Máximo disponível: ${equipment.quantity}`);
        }
        
        // Verificar conflitos de horário
        const conflicts = await Reservation.checkConflicts(
            equipmentId,
            equipmentNumbers,
            date,
            startTime,
            endTime,
            excludeReservationId
        );
        
        if (conflicts.length > 0) {
            const conflictNumbers = conflicts.map(c => {
                const numbers = JSON.parse(c.equipment_numbers || '[]');
                return numbers.join(', ');
            }).join('; ');
            
            errors.push(`Conflito de horário detectado com equipamentos: ${conflictNumbers}`);
        }
        
    } catch (error) {
        console.error('Erro ao verificar disponibilidade do equipamento:', error);
        errors.push('Erro ao verificar disponibilidade do equipamento');
    }
    
    return errors;
}

async function checkBusinessRules(reservationData, excludeReservationId = null) {
    const errors = [];
    
    const {
        equipment_id,
        equipment_numbers,
        date,
        start_time,
        end_time,
        user_id
    } = reservationData;
    
    // Verificar horário de funcionamento
    if (!isWithinWorkingHours(start_time, end_time)) {
        errors.push(`Reservas devem estar dentro do horário de funcionamento: ${BUSINESS_RULES.WORKING_HOURS.START} às ${BUSINESS_RULES.WORKING_HOURS.END}`);
    }
    
    // Verificar antecedência
    if (!isValidAdvanceTime(date, start_time)) {
        errors.push(`Reservas devem ser feitas com antecedência mínima de ${BUSINESS_RULES.MIN_ADVANCE_HOURS} hora(s) e máxima de ${BUSINESS_RULES.MAX_ADVANCE_DAYS} dias`);
    }
    
    // Verificar duração
    if (!isValidDuration(start_time, end_time)) {
        errors.push(`Duração da reserva deve ser entre ${BUSINESS_RULES.MIN_DURATION_MINUTES} minutos e ${BUSINESS_RULES.MAX_DURATION_MINUTES} minutos`);
    }
    
    // Verificar dia da semana
    if (!isAllowedWeekday(date)) {
        errors.push('Reservas são permitidas apenas de segunda a sexta-feira');
    }
    
    // Verificar feriados
    if (isHoliday(date)) {
        errors.push('Reservas não são permitidas em feriados');
    }
    
    // Verificar limites do usuário
    if (user_id) {
        const userLimitErrors = await checkUserReservationLimits(user_id, date, excludeReservationId);
        errors.push(...userLimitErrors);
    }
    
    // Verificar disponibilidade do equipamento
    if (equipment_id && equipment_numbers) {
        const availabilityErrors = await checkEquipmentAvailability(
            equipment_id,
            equipment_numbers,
            date,
            start_time,
            end_time,
            excludeReservationId
        );
        errors.push(...availabilityErrors);
    }
    
    return {
        isValid: errors.length === 0,
        errors
    };
}

// Verificar se uma reserva pode ser cancelada
function canCancelReservation(reservation, userId, userRole) {
    const errors = [];
    
    // Verificar se a reserva pertence ao usuário ou se é admin
    if (reservation.user_id !== userId && userRole !== 'admin') {
        errors.push('Você só pode cancelar suas próprias reservas');
    }
    
    // Verificar status da reserva
    if (!['pending', 'approved'].includes(reservation.status)) {
        errors.push('Apenas reservas pendentes ou aprovadas podem ser canceladas');
    }
    
    // Verificar se ainda há tempo para cancelar (pelo menos 2 horas de antecedência)
    const reservationDateTime = new Date(`${reservation.date} ${reservation.start_time}`);
    const now = new Date();
    const timeDiff = (reservationDateTime - now) / (1000 * 60 * 60); // em horas
    
    if (timeDiff < 2) {
        errors.push('Reservas devem ser canceladas com pelo menos 2 horas de antecedência');
    }
    
    return {
        canCancel: errors.length === 0,
        errors
    };
}

// Verificar se uma reserva pode ser editada
function canEditReservation(reservation, userId, userRole) {
    const errors = [];
    
    // Verificar se a reserva pertence ao usuário ou se é admin
    if (reservation.user_id !== userId && userRole !== 'admin') {
        errors.push('Você só pode editar suas próprias reservas');
    }
    
    // Verificar status da reserva
    if (!['pending'].includes(reservation.status)) {
        errors.push('Apenas reservas pendentes podem ser editadas');
    }
    
    // Verificar se ainda há tempo para editar (pelo menos 4 horas de antecedência)
    const reservationDateTime = new Date(`${reservation.date} ${reservation.start_time}`);
    const now = new Date();
    const timeDiff = (reservationDateTime - now) / (1000 * 60 * 60); // em horas
    
    if (timeDiff < 4) {
        errors.push('Reservas devem ser editadas com pelo menos 4 horas de antecedência');
    }
    
    return {
        canEdit: errors.length === 0,
        errors
    };
}

module.exports = {
    checkBusinessRules,
    canCancelReservation,
    canEditReservation,
    checkUserReservationLimits,
    checkEquipmentAvailability,
    BUSINESS_RULES
};