const Equipment = require('../models/Equipment');
const { validateEquipment } = require('../../middleware/validation/equipmentValidator');

class EquipmentController {
    // Listar todos os equipamentos com disponibilidade real
    static async getAllEquipment(req, res) {
        try {
            const filters = {
                type: req.query.type,
                available: req.query.available
            };
            
            // Remover filtros vazios
            Object.keys(filters).forEach(key => {
                if (filters[key] === undefined || filters[key] === '') delete filters[key];
            });
            
            const equipment = await Equipment.findAll(filters);
            
            res.json({
                success: true,
                data: equipment,
                count: equipment.length,
                message: 'Lista inclui disponibilidade real baseada em empréstimos ativos'
            });
        } catch (error) {
            console.error('Erro ao buscar equipamentos:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                error: error.message
            });
        }
    }

    // Listar apenas equipamentos disponíveis (não emprestados)
    static async getAvailableEquipment(req, res) {
        try {
            const equipment = await Equipment.findAvailable();
            
            res.json({
                success: true,
                data: equipment,
                count: equipment.length,
                message: 'Apenas equipamentos com disponibilidade real > 0'
            });
        } catch (error) {
            console.error('Erro ao buscar equipamentos disponíveis:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                error: error.message
            });
        }
    }

    // Buscar equipamento por ID
    static async getEquipmentById(req, res) {
        try {
            const { id } = req.params;
            const equipment = await Equipment.findById(id);
            
            if (!equipment) {
                return res.status(404).json({
                    success: false,
                    message: 'Equipamento não encontrado'
                });
            }
            
            res.json({
                success: true,
                data: equipment
            });
        } catch (error) {
            console.error('Erro ao buscar equipamento:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                error: error.message
            });
        }
    }

    // Buscar equipamentos por tipo
    static async getEquipmentByType(req, res) {
        try {
            const { type } = req.params;
            const equipment = await Equipment.findByType(type);
            
            res.json({
                success: true,
                data: equipment,
                count: equipment.length
            });
        } catch (error) {
            console.error('Erro ao buscar equipamentos por tipo:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                error: error.message
            });
        }
    }

    // Criar novo equipamento (apenas admin)
    static async createEquipment(req, res) {
        try {
            // Verificar se é admin
            if (req.user.role !== 'admin') {
                return res.status(403).json({
                    success: false,
                    message: 'Acesso negado. Apenas administradores podem criar equipamentos.'
                });
            }
            
            // Validar dados
            const validationResult = validateEquipment(req.body);
            if (!validationResult.isValid) {
                return res.status(400).json({
                    success: false,
                    message: 'Dados inválidos',
                    errors: validationResult.errors
                });
            }
            
            const equipmentData = req.body;
            const newEquipment = await Equipment.create(equipmentData);
            
            res.status(201).json({
                success: true,
                message: 'Equipamento criado com sucesso',
                data: newEquipment
            });
        } catch (error) {
            console.error('Erro ao criar equipamento:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                error: error.message
            });
        }
    }

    // Atualizar equipamento (apenas admin)
    static async updateEquipment(req, res) {
        try {
            // Verificar se é admin
            if (req.user.role !== 'admin') {
                return res.status(403).json({
                    success: false,
                    message: 'Acesso negado. Apenas administradores podem atualizar equipamentos.'
                });
            }
            
            const { id } = req.params;
            
            // Verificar se o equipamento existe
            const equipment = await Equipment.findById(id);
            if (!equipment) {
                return res.status(404).json({
                    success: false,
                    message: 'Equipamento não encontrado'
                });
            }
            
            // Validar dados (parcial)
            const validationResult = validateEquipment(req.body, true);
            if (!validationResult.isValid) {
                return res.status(400).json({
                    success: false,
                    message: 'Dados inválidos',
                    errors: validationResult.errors
                });
            }
            
            const updatedEquipment = await Equipment.update(id, req.body);
            
            res.json({
                success: true,
                message: 'Equipamento atualizado com sucesso',
                data: updatedEquipment
            });
        } catch (error) {
            console.error('Erro ao atualizar equipamento:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                error: error.message
            });
        }
    }

    // Verificar disponibilidade de números específicos
    static async checkAvailability(req, res) {
        try {
            const { id } = req.params;
            const { numbers, date, start_time, end_time } = req.query;
            
            if (!numbers || !date || !start_time || !end_time) {
                return res.status(400).json({
                    success: false,
                    message: 'Parâmetros obrigatórios: numbers, date, start_time, end_time'
                });
            }
            
            const equipmentNumbers = Array.isArray(numbers) ? numbers : numbers.split(',').map(n => parseInt(n));
            
            const availability = await Equipment.checkAvailability(
                parseInt(id),
                equipmentNumbers,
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

    // Obter estatísticas de uso
    static async getUsageStats(req, res) {
        try {
            const { id } = req.params;
            const { start_date, end_date } = req.query;
            
            const stats = await Equipment.getUsageStats(id, start_date, end_date);
            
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
    }

    // Deletar equipamento (apenas admin)
    static async deleteEquipment(req, res) {
        try {
            // Verificar se é admin
            if (req.user.role !== 'admin') {
                return res.status(403).json({
                    success: false,
                    message: 'Acesso negado. Apenas administradores podem deletar equipamentos.'
                });
            }
            
            const { id } = req.params;
            
            // Verificar se o equipamento existe
            const equipment = await Equipment.findById(id);
            if (!equipment) {
                return res.status(404).json({
                    success: false,
                    message: 'Equipamento não encontrado'
                });
            }
            
            const result = await Equipment.delete(id);
            
            if (!result.success) {
                return res.status(400).json({
                    success: false,
                    message: result.message
                });
            }
            
            res.json({
                success: true,
                message: 'Equipamento deletado com sucesso'
            });
        } catch (error) {
            console.error('Erro ao deletar equipamento:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                error: error.message
            });
        }
    }

    // Obter tipos de equipamento disponíveis
    static async getEquipmentTypes(req, res) {
        try {
            const equipment = await Equipment.findAll();
            const types = [...new Set(equipment.map(eq => eq.type))].sort();
            
            res.json({
                success: true,
                data: types
            });
        } catch (error) {
            console.error('Erro ao obter tipos de equipamento:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                error: error.message
            });
        }
    }

    // Atualizar disponibilidade (para manutenção)
    static async updateAvailability(req, res) {
        try {
            // Verificar se é admin
            if (req.user.role !== 'admin') {
                return res.status(403).json({
                    success: false,
                    message: 'Acesso negado. Apenas administradores podem atualizar disponibilidade.'
                });
            }
            
            const { id } = req.params;
            const { available } = req.body;
            
            if (typeof available !== 'boolean') {
                return res.status(400).json({
                    success: false,
                    message: 'O campo available deve ser um boolean'
                });
            }
            
            const result = await Equipment.updateAvailability(id, available);
            
            res.json({
                success: true,
                message: 'Disponibilidade atualizada com sucesso',
                data: result
            });
        } catch (error) {
            console.error('Erro ao atualizar disponibilidade:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                error: error.message
            });
        }
    }
}

module.exports = EquipmentController;