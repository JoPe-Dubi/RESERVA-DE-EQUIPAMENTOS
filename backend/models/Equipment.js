const { getDatabase } = require('../database/connection');

class Equipment {
    constructor(data) {
        this.id = data.id;
        this.name = data.name;
        this.type = data.type;
        this.quantity = data.quantity;
        this.available = data.available;
        this.description = data.description;
        this.created_at = data.created_at;
        this.updated_at = data.updated_at;
    }

    // Buscar todos os equipamentos com disponibilidade real
    static async findAll(filters = {}) {
        const db = getDatabase();
        
        return new Promise((resolve, reject) => {
            let sql = `
                SELECT e.*, 
                       COALESCE(SUM(CASE WHEN r.status = 'borrowed' THEN JSON_ARRAY_LENGTH(r.equipment_numbers) ELSE 0 END), 0) as borrowed_count,
                       (e.quantity - COALESCE(SUM(CASE WHEN r.status = 'borrowed' THEN JSON_ARRAY_LENGTH(r.equipment_numbers) ELSE 0 END), 0)) as real_available
                FROM equipment e
                LEFT JOIN reservations r ON e.id = r.equipment_id
                WHERE 1=1
            `;
            
            const params = [];
            
            // Aplicar filtros
            if (filters.type) {
                sql += ' AND e.type = ?';
                params.push(filters.type);
            }
            
            if (filters.available === 'true') {
                sql += ' AND (e.quantity - COALESCE(SUM(CASE WHEN r.status = \'borrowed\' THEN JSON_ARRAY_LENGTH(r.equipment_numbers) ELSE 0 END), 0)) > 0';
            } else if (filters.available === 'false') {
                sql += ' AND (e.quantity - COALESCE(SUM(CASE WHEN r.status = \'borrowed\' THEN JSON_ARRAY_LENGTH(r.equipment_numbers) ELSE 0 END), 0)) = 0';
            }
            
            sql += ' GROUP BY e.id ORDER BY e.name';
            
            db.all(sql, params, (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    const equipment = rows.map(row => {
                        const equipmentData = new Equipment(row);
                        equipmentData.borrowed_count = row.borrowed_count;
                        equipmentData.real_available = row.real_available;
                        return equipmentData;
                    });
                    resolve(equipment);
                }
            });
        });
    }

    // Buscar por ID com disponibilidade real
    static async findById(id) {
        const db = getDatabase();
        
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT e.*, 
                       COALESCE(SUM(CASE WHEN r.status = 'borrowed' THEN JSON_ARRAY_LENGTH(r.equipment_numbers) ELSE 0 END), 0) as borrowed_count,
                       (e.quantity - COALESCE(SUM(CASE WHEN r.status = 'borrowed' THEN JSON_ARRAY_LENGTH(r.equipment_numbers) ELSE 0 END), 0)) as real_available
                FROM equipment e
                LEFT JOIN reservations r ON e.id = r.equipment_id
                WHERE e.id = ?
                GROUP BY e.id
            `;
            
            db.get(sql, [id], (err, row) => {
                if (err) {
                    reject(err);
                } else if (!row) {
                    resolve(null);
                } else {
                    const equipmentData = new Equipment(row);
                    equipmentData.borrowed_count = row.borrowed_count;
                    equipmentData.real_available = row.real_available;
                    resolve(equipmentData);
                }
            });
        });
    }

    // Buscar por tipo com disponibilidade real
    static async findByType(type) {
        const db = getDatabase();
        
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT e.*, 
                       COALESCE(SUM(CASE WHEN r.status = 'borrowed' THEN JSON_ARRAY_LENGTH(r.equipment_numbers) ELSE 0 END), 0) as borrowed_count,
                       (e.quantity - COALESCE(SUM(CASE WHEN r.status = 'borrowed' THEN JSON_ARRAY_LENGTH(r.equipment_numbers) ELSE 0 END), 0)) as real_available
                FROM equipment e
                LEFT JOIN reservations r ON e.id = r.equipment_id
                WHERE e.type = ?
                GROUP BY e.id
                ORDER BY e.name
            `;
            
            db.all(sql, [type], (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    const equipment = rows.map(row => {
                        const equipmentData = new Equipment(row);
                        equipmentData.borrowed_count = row.borrowed_count;
                        equipmentData.real_available = row.real_available;
                        return equipmentData;
                    });
                    resolve(equipment);
                }
            });
        });
    }

    // Criar novo equipamento
    static async create(equipmentData) {
        const db = getDatabase();
        
        return new Promise((resolve, reject) => {
            const sql = `
                INSERT INTO equipment (name, type, quantity, available, description)
                VALUES (?, ?, ?, ?, ?)
            `;
            
            const params = [
                equipmentData.name,
                equipmentData.type,
                equipmentData.quantity,
                equipmentData.available || equipmentData.quantity,
                equipmentData.description
            ];
            
            db.run(sql, params, function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve({ id: this.lastID, ...equipmentData });
                }
            });
        });
    }

    // Atualizar equipamento
    static async update(id, equipmentData) {
        const db = getDatabase();
        
        return new Promise((resolve, reject) => {
            const sql = `
                UPDATE equipment 
                SET name = ?, type = ?, quantity = ?, available = ?, 
                    description = ?, updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            `;
            
            const params = [
                equipmentData.name,
                equipmentData.type,
                equipmentData.quantity,
                equipmentData.available,
                equipmentData.description,
                id
            ];
            
            db.run(sql, params, function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve({ id, ...equipmentData, changes: this.changes });
                }
            });
        });
    }

    // Atualizar disponibilidade
    static async updateAvailability(id, available) {
        const db = getDatabase();
        
        return new Promise((resolve, reject) => {
            const sql = 'UPDATE equipment SET available = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?';
            
            db.run(sql, [available, id], function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve({ id, available, changes: this.changes });
                }
            });
        });
    }

    // Verificar disponibilidade de números específicos
    static async checkAvailability(equipmentId, equipmentNumbers, date, startTime, endTime, excludeReservationId = null) {
        const db = getDatabase();
        
        return new Promise((resolve, reject) => {
            let sql = `
                SELECT equipment_numbers FROM reservations 
                WHERE equipment_id = ? 
                AND date = ? 
                AND status IN ('pending', 'approved', 'borrowed')
                AND (
                    (start_time <= ? AND end_time > ?) OR
                    (start_time < ? AND end_time >= ?) OR
                    (start_time >= ? AND end_time <= ?)
                )
            `;
            
            const params = [equipmentId, date, startTime, startTime, endTime, endTime, startTime, endTime];
            
            if (excludeReservationId) {
                sql += ' AND id != ?';
                params.push(excludeReservationId);
            }
            
            db.all(sql, params, (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    // Coletar todos os números já reservados
                    const reservedNumbers = new Set();
                    
                    rows.forEach(row => {
                        const numbers = JSON.parse(row.equipment_numbers || '[]');
                        numbers.forEach(num => reservedNumbers.add(num));
                    });
                    
                    // Verificar quais números solicitados estão disponíveis
                    const unavailableNumbers = equipmentNumbers.filter(num => reservedNumbers.has(num));
                    const availableNumbers = equipmentNumbers.filter(num => !reservedNumbers.has(num));
                    
                    resolve({
                        available: unavailableNumbers.length === 0,
                        availableNumbers,
                        unavailableNumbers,
                        reservedNumbers: Array.from(reservedNumbers)
                    });
                }
            });
        });
    }

    // Buscar apenas equipamentos disponíveis (não emprestados)
    static async findAvailable() {
        const db = getDatabase();
        
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT e.*, 
                       COALESCE(SUM(CASE WHEN r.status = 'borrowed' THEN JSON_ARRAY_LENGTH(r.equipment_numbers) ELSE 0 END), 0) as borrowed_count,
                       (e.quantity - COALESCE(SUM(CASE WHEN r.status = 'borrowed' THEN JSON_ARRAY_LENGTH(r.equipment_numbers) ELSE 0 END), 0)) as real_available
                FROM equipment e
                LEFT JOIN reservations r ON e.id = r.equipment_id
                GROUP BY e.id
                HAVING real_available > 0
                ORDER BY e.name
            `;
            
            db.all(sql, [], (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    const equipment = rows.map(row => {
                        const equipmentData = new Equipment(row);
                        equipmentData.borrowed_count = row.borrowed_count;
                        equipmentData.real_available = row.real_available;
                        return equipmentData;
                    });
                    resolve(equipment);
                }
            });
        });
    }

    // Obter estatísticas de uso
    static async getUsageStats(equipmentId, startDate, endDate) {
        const db = getDatabase();
        
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT 
                    COUNT(*) as total_reservations,
                    COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_reservations,
                    COUNT(CASE WHEN status = 'borrowed' THEN 1 END) as borrowed_reservations,
                    COUNT(CASE WHEN status = 'returned' THEN 1 END) as returned_reservations
                FROM reservations 
                WHERE equipment_id = ? 
                AND date BETWEEN ? AND ?
            `;
            
            db.get(sql, [equipmentId, startDate, endDate], (err, row) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(row);
                }
            });
        });
    }

    // Deletar equipamento
    static async delete(id) {
        const db = getDatabase();
        
        return new Promise((resolve, reject) => {
            // Verificar se há reservas ativas
            const checkSql = `
                SELECT COUNT(*) as count FROM reservations 
                WHERE equipment_id = ? AND status IN ('pending', 'approved', 'borrowed')
            `;
            
            db.get(checkSql, [id], (err, row) => {
                if (err) {
                    reject(err);
                } else if (row.count > 0) {
                    reject(new Error('Não é possível deletar equipamento com reservas ativas'));
                } else {
                    const deleteSql = 'DELETE FROM equipment WHERE id = ?';
                    
                    db.run(deleteSql, [id], function(err) {
                        if (err) {
                            reject(err);
                        } else {
                            resolve({ id, changes: this.changes });
                        }
                    });
                }
            });
        });
    }
}

module.exports = Equipment;