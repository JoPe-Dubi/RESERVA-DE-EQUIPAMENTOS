const Reservation = require('../models/Reservation');
const Equipment = require('../models/Equipment');
const { validateReservation } = require('../../middleware/validation/reservationValidator');
const { checkBusinessRules } = require('../../middleware/business/reservationRules');

class ReservationController {
    // Listar todas as reservas
    static async getAllReservations(req, res) {
        try {
            const filters = {
                date: req.query.date,
                status: req.query.status,
                equipment_id: req.query.equipment_id
            };
            
            // Remover filtros vazios
            Object.keys(filters).forEach(key => {
                if (!filters[key]) delete filters[key];
            });
            
            const reservations = await Reservation.findAll(filters);
            
            res.json({
                success: true,
                data: reservations,
                count: reservations.length
            });
        } catch (error) {
            console.error('Erro ao buscar reservas:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                error: error.message
            });
        }
    }

    // Buscar reserva por ID
    static async getReservationById(req, res) {
        try {
            const { id } = req.params;
            const reservation = await Reservation.findById(id);
            
            if (!reservation) {
                return res.status(404).json({
                    success: false,
                    message: 'Reserva não encontrada'
                });
            }
            
            res.json({
                success: true,
                data: reservation
            });
        } catch (error) {
            console.error('Erro ao buscar reserva:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                error: error.message
            });
        }
    }

    // Criar nova reserva
    static async createReservation(req, res) {
        try {
            // Validar dados da requisição
            const validationResult = validateReservation(req.body);
            if (!validationResult.isValid) {
                return res.status(400).json({
                    success: false,
                    message: 'Dados inválidos',
                    errors: validationResult.errors
                });
            }
            
            const reservationData = req.body;
            
            // Verificar se o equipamento existe
            const equipment = await Equipment.findById(reservationData.equipment_id);
            if (!equipment) {
                return res.status(404).json({
                    success: false,
                    message: 'Equipamento não encontrado'
                });
            }
            
            // Verificar regras de negócio
            const businessRulesResult = await checkBusinessRules(reservationData);
            if (!businessRulesResult.isValid) {
                return res.status(400).json({
                    success: false,
                    message: 'Violação de regras de negócio',
                    errors: businessRulesResult.errors
                });
            }
            
            // Verificar conflitos de horário
            const conflicts = await Reservation.checkConflicts(
                reservationData.equipment_id,
                reservationData.equipment_numbers,
                reservationData.date,
                reservationData.start_time,
                reservationData.end_time
            );
            
            if (conflicts.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: 'Conflito de horário detectado',
                    conflicts: conflicts.map(c => ({
                        id: c.id,
                        date: c.date,
                        start_time: c.start_time,
                        end_time: c.end_time,
                        equipment_numbers: JSON.parse(c.equipment_numbers || '[]')
                    }))
                });
            }
            
            // Adicionar ID do usuário da sessão
            reservationData.user_id = req.user?.id || 1; // Fallback para admin
            
            // Criar reserva
            const newReservation = await Reservation.create(reservationData);
            
            res.status(201).json({
                success: true,
                message: 'Reserva criada com sucesso',
                data: newReservation
            });
        } catch (error) {
            console.error('Erro ao criar reserva:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                error: error.message
            });
        }
    }

    // Atualizar status da reserva
    static async updateReservationStatus(req, res) {
        try {
            const { id } = req.params;
            const { status } = req.body;
            
            // Validar status
            const validStatuses = ['pending', 'approved', 'rejected', 'borrowed', 'returned', 'cancelled'];
            if (!validStatuses.includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: 'Status inválido',
                    validStatuses
                });
            }
            
            // Verificar se a reserva existe
            const reservation = await Reservation.findById(id);
            if (!reservation) {
                return res.status(404).json({
                    success: false,
                    message: 'Reserva não encontrada'
                });
            }
            
            // Atualizar status
            const result = await Reservation.updateStatus(id, status);
            
            res.json({
                success: true,
                message: 'Status atualizado com sucesso',
                data: result
            });
        } catch (error) {
            console.error('Erro ao atualizar status:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                error: error.message
            });
        }
    }

    // Verificar disponibilidade
    static async checkAvailability(req, res) {
        try {
            const { equipment_id, equipment_numbers, date, start_time, end_time } = req.query;
            
            if (!equipment_id || !equipment_numbers || !date || !start_time || !end_time) {
                return res.status(400).json({
                    success: false,
                    message: 'Parâmetros obrigatórios: equipment_id, equipment_numbers, date, start_time, end_time'
                });
            }
            
            const numbers = Array.isArray(equipment_numbers) ? equipment_numbers : equipment_numbers.split(',').map(n => parseInt(n));
            
            const availability = await Equipment.checkAvailability(
                parseInt(equipment_id),
                numbers,
                date,
                start_time,
                end_time
            );
            
            res.json({
                success: true,
                data: availability
            });
        } catch (error) {
            console.error('Erro ao verificar disponibilidade:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                error: error.message
            });
        }
    }

    // Deletar reserva
    static async deleteReservation(req, res) {
        try {
            const { id } = req.params;
            
            // Verificar se a reserva existe
            const reservation = await Reservation.findById(id);
            if (!reservation) {
                return res.status(404).json({
                    success: false,
                    message: 'Reserva não encontrada'
                });
            }
            
            // Verificar permissões (apenas admin ou dono da reserva)
            if (req.user.role !== 'admin' && req.user.id !== reservation.user_id) {
                return res.status(403).json({
                    success: false,
                    message: 'Sem permissão para deletar esta reserva'
                });
            }
            
            // Verificar se pode ser deletada (apenas pendentes ou rejeitadas)
            if (!['pending', 'rejected', 'cancelled'].includes(reservation.status)) {
                return res.status(400).json({
                    success: false,
                    message: 'Apenas reservas pendentes, rejeitadas ou canceladas podem ser deletadas'
                });
            }
            
            const result = await Reservation.delete(id);
            
            res.json({
                success: true,
                message: 'Reserva deletada com sucesso',
                data: result
            });
        } catch (error) {
            console.error('Erro ao deletar reserva:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                error: error.message
            });
        }
    }

    // Obter reservas do usuário logado
    static async getUserReservations(req, res) {
        try {
            const userId = req.user.id;
            const filters = { user_id: userId };
            
            // Adicionar filtros opcionais
            if (req.query.status) filters.status = req.query.status;
            if (req.query.date) filters.date = req.query.date;
            
            const reservations = await Reservation.findAll(filters);
            
            res.json({
                success: true,
                data: reservations,
                count: reservations.length
            });
        } catch (error) {
            console.error('Erro ao buscar reservas do usuário:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                error: error.message
            });
        }
    }
}

module.exports = ReservationController;