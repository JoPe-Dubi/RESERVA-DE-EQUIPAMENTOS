const { getDatabase } = require('../database/connection');

class Reservation {
    constructor(data) {
        this.id = data.id;
        this.user_id = data.user_id;
        this.equipment_id = data.equipment_id;
        this.equipment_numbers = data.equipment_numbers;
        this.location_id = data.location_id;
        this.course_id = data.course_id;
        this.requester_id = data.requester_id;
        this.date = data.date;
        this.start_time = data.start_time;
        this.end_time = data.end_time;
        this.observations = data.observations;
        this.status = data.status || 'pending';
        this.created_at = data.created_at;
        this.updated_at = data.updated_at;
    }

    // Criar nova reserva
    static async create(reservationData) {
        const db = getDatabase();
        
        return new Promise((resolve, reject) => {
            const sql = `
                INSERT INTO reservations (
                    user_id, equipment_id, equipment_numbers, location_id, 
                    course_id, requester_id, date, start_time, end_time, 
                    observations, status
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `;
            
            const params = [
                reservationData.user_id,
                reservationData.equipment_id,
                JSON.stringify(reservationData.equipment_numbers),
                reservationData.location_id,
                reservationData.course_id,
                reservationData.requester_id,
                reservationData.date,
                reservationData.start_time,
                reservationData.end_time,
                reservationData.observations,
                reservationData.status || 'pending'
            ];
            
            db.run(sql, params, function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve({ id: this.lastID, ...reservationData });
                }
            });
        });
    }

    // Buscar todas as reservas com joins
    static async findAll(filters = {}) {
        const db = getDatabase();
        
        return new Promise((resolve, reject) => {
            let sql = `
                SELECT 
                    r.*,
                    u.name as user_name,
                    e.name as equipment_name,
                    e.type as equipment_type,
                    l.name as location_name,
                    c.name as course_name,
                    req.name as requester_name
                FROM reservations r
                LEFT JOIN users u ON r.user_id = u.id
                LEFT JOIN equipment e ON r.equipment_id = e.id
                LEFT JOIN locations l ON r.location_id = l.id
                LEFT JOIN courses c ON r.course_id = c.id
                LEFT JOIN requesters req ON r.requester_id = req.id
            `;
            
            const conditions = [];
            const params = [];
            
            if (filters.date) {
                conditions.push('r.date = ?');
                params.push(filters.date);
            }
            
            if (filters.status) {
                conditions.push('r.status = ?');
                params.push(filters.status);
            }
            
            if (filters.equipment_id) {
                conditions.push('r.equipment_id = ?');
                params.push(filters.equipment_id);
            }
            
            if (conditions.length > 0) {
                sql += ' WHERE ' + conditions.join(' AND ');
            }
            
            sql += ' ORDER BY r.date DESC, r.start_time DESC';
            
            db.all(sql, params, (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    const reservations = rows.map(row => {
                        const reservation = new Reservation(row);
                        reservation.equipment_numbers = JSON.parse(row.equipment_numbers || '[]');
                        reservation.user_name = row.user_name;
                        reservation.equipment_name = row.equipment_name;
                        reservation.equipment_type = row.equipment_type;
                        reservation.location_name = row.location_name;
                        reservation.course_name = row.course_name;
                        reservation.requester_name = row.requester_name;
                        return reservation;
                    });
                    resolve(reservations);
                }
            });
        });
    }

    // Buscar por ID
    static async findById(id) {
        const db = getDatabase();
        
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT 
                    r.*,
                    u.name as user_name,
                    e.name as equipment_name,
                    e.type as equipment_type,
                    l.name as location_name,
                    c.name as course_name,
                    req.name as requester_name
                FROM reservations r
                LEFT JOIN users u ON r.user_id = u.id
                LEFT JOIN equipment e ON r.equipment_id = e.id
                LEFT JOIN locations l ON r.location_id = l.id
                LEFT JOIN courses c ON r.course_id = c.id
                LEFT JOIN requesters req ON r.requester_id = req.id
                WHERE r.id = ?
            `;
            
            db.get(sql, [id], (err, row) => {
                if (err) {
                    reject(err);
                } else if (!row) {
                    resolve(null);
                } else {
                    const reservation = new Reservation(row);
                    reservation.equipment_numbers = JSON.parse(row.equipment_numbers || '[]');
                    reservation.user_name = row.user_name;
                    reservation.equipment_name = row.equipment_name;
                    reservation.equipment_type = row.equipment_type;
                    reservation.location_name = row.location_name;
                    reservation.course_name = row.course_name;
                    reservation.requester_name = row.requester_name;
                    resolve(reservation);
                }
            });
        });
    }

    // Atualizar status da reserva
    static async updateStatus(id, status) {
        const db = getDatabase();
        
        return new Promise((resolve, reject) => {
            const sql = 'UPDATE reservations SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?';
            
            db.run(sql, [status, id], function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve({ id, status, changes: this.changes });
                }
            });
        });
    }

    // Verificar conflitos de horário
    static async checkConflicts(equipmentId, equipmentNumbers, date, startTime, endTime, excludeId = null) {
        const db = getDatabase();
        
        return new Promise((resolve, reject) => {
            let sql = `
                SELECT * FROM reservations 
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
            
            if (excludeId) {
                sql += ' AND id != ?';
                params.push(excludeId);
            }
            
            db.all(sql, params, (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    // Verificar conflitos específicos de números de equipamento
                    const conflicts = rows.filter(reservation => {
                        const reservedNumbers = JSON.parse(reservation.equipment_numbers || '[]');
                        return equipmentNumbers.some(num => reservedNumbers.includes(num));
                    });
                    
                    resolve(conflicts);
                }
            });
        });
    }

    // Deletar reserva
    static async delete(id) {
        const db = getDatabase();
        
        return new Promise((resolve, reject) => {
            const sql = 'DELETE FROM reservations WHERE id = ?';
            
            db.run(sql, [id], function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve({ id, changes: this.changes });
                }
            });
        });
    }
}

module.exports = Reservation;