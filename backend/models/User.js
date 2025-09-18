const db = require('../database/connection');

class User {
    // Buscar todos os usuários
    static async findAll(filters = {}) {
        return new Promise((resolve, reject) => {
            let query = `
                SELECT id, name, email, role, created_at, updated_at
                FROM users
                WHERE 1=1
            `;
            const params = [];

            // Aplicar filtros
            if (filters.role) {
                query += ' AND role = ?';
                params.push(filters.role);
            }

            if (filters.search) {
                query += ' AND (name LIKE ? OR email LIKE ?)';
                params.push(`%${filters.search}%`, `%${filters.search}%`);
            }

            query += ' ORDER BY name ASC';

            db.all(query, params, (err, rows) => {
                if (err) {
                    console.error('Erro ao buscar usuários:', err);
                    reject(err);
                } else {
                    resolve(rows);
                }
            });
        });
    }

    // Buscar usuário por ID
    static async findById(id) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT id, name, email, role, created_at, updated_at
                FROM users
                WHERE id = ?
            `;

            db.get(query, [id], (err, row) => {
                if (err) {
                    console.error('Erro ao buscar usuário por ID:', err);
                    reject(err);
                } else {
                    resolve(row);
                }
            });
        });
    }

    // Buscar usuário por email (incluindo senha para autenticação)
    static async findByEmail(email) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT id, name, email, password, role, created_at, updated_at
                FROM users
                WHERE email = ?
            `;

            db.get(query, [email], (err, row) => {
                if (err) {
                    console.error('Erro ao buscar usuário por email:', err);
                    reject(err);
                } else {
                    resolve(row);
                }
            });
        });
    }

    // Criar novo usuário
    static async create(userData) {
        return new Promise((resolve, reject) => {
            const { name, email, password, role = 'user' } = userData;
            
            const query = `
                INSERT INTO users (name, email, password, role, created_at, updated_at)
                VALUES (?, ?, ?, ?, datetime('now'), datetime('now'))
            `;

            db.run(query, [name, email, password, role], function(err) {
                if (err) {
                    console.error('Erro ao criar usuário:', err);
                    reject(err);
                } else {
                    // Buscar o usuário criado (sem senha)
                    User.findById(this.lastID)
                        .then(user => {
                            resolve({
                                id: this.lastID,
                                name,
                                email,
                                role,
                                created_at: new Date().toISOString(),
                                updated_at: new Date().toISOString()
                            });
                        })
                        .catch(reject);
                }
            });
        });
    }

    // Atualizar usuário
    static async update(id, updateData) {
        return new Promise((resolve, reject) => {
            const fields = [];
            const values = [];

            // Construir query dinamicamente baseada nos campos fornecidos
            Object.keys(updateData).forEach(key => {
                if (['name', 'email', 'password', 'role'].includes(key)) {
                    fields.push(`${key} = ?`);
                    values.push(updateData[key]);
                }
            });

            if (fields.length === 0) {
                reject(new Error('Nenhum campo válido para atualizar'));
                return;
            }

            fields.push('updated_at = datetime(\'now\')');
            values.push(id);

            const query = `
                UPDATE users 
                SET ${fields.join(', ')}
                WHERE id = ?
            `;

            db.run(query, values, function(err) {
                if (err) {
                    console.error('Erro ao atualizar usuário:', err);
                    reject(err);
                } else if (this.changes === 0) {
                    reject(new Error('Usuário não encontrado'));
                } else {
                    // Buscar usuário atualizado
                    User.findById(id)
                        .then(resolve)
                        .catch(reject);
                }
            });
        });
    }

    // Deletar usuário
    static async delete(id) {
        return new Promise((resolve, reject) => {
            // Primeiro verificar se o usuário tem reservas ativas
            const checkQuery = `
                SELECT COUNT(*) as count
                FROM reservations
                WHERE user_id = ? AND status IN ('pending', 'approved', 'borrowed')
            `;

            db.get(checkQuery, [id], (err, row) => {
                if (err) {
                    console.error('Erro ao verificar reservas do usuário:', err);
                    reject(err);
                    return;
                }

                if (row.count > 0) {
                    reject(new Error('Não é possível deletar usuário com reservas ativas'));
                    return;
                }

                // Deletar usuário
                const deleteQuery = 'DELETE FROM users WHERE id = ?';
                
                db.run(deleteQuery, [id], function(err) {
                    if (err) {
                        console.error('Erro ao deletar usuário:', err);
                        reject(err);
                    } else if (this.changes === 0) {
                        reject(new Error('Usuário não encontrado'));
                    } else {
                        resolve({ 
                            success: true, 
                            message: 'Usuário deletado com sucesso',
                            deletedId: id
                        });
                    }
                });
            });
        });
    }

    // Contar usuários por role
    static async countByRole() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT role, COUNT(*) as count
                FROM users
                GROUP BY role
            `;

            db.all(query, [], (err, rows) => {
                if (err) {
                    console.error('Erro ao contar usuários por role:', err);
                    reject(err);
                } else {
                    const result = {};
                    rows.forEach(row => {
                        result[row.role] = row.count;
                    });
                    resolve(result);
                }
            });
        });
    }

    // Buscar usuários com suas estatísticas de reservas
    static async findWithReservationStats(filters = {}) {
        return new Promise((resolve, reject) => {
            let query = `
                SELECT 
                    u.id,
                    u.name,
                    u.email,
                    u.role,
                    u.created_at,
                    u.updated_at,
                    COUNT(r.id) as total_reservations,
                    COUNT(CASE WHEN r.status = 'pending' THEN 1 END) as pending_reservations,
                    COUNT(CASE WHEN r.status = 'approved' THEN 1 END) as approved_reservations,
                    COUNT(CASE WHEN r.status = 'borrowed' THEN 1 END) as borrowed_reservations
                FROM users u
                LEFT JOIN reservations r ON u.id = r.user_id
                WHERE 1=1
            `;
            const params = [];

            // Aplicar filtros
            if (filters.role) {
                query += ' AND u.role = ?';
                params.push(filters.role);
            }

            if (filters.search) {
                query += ' AND (u.name LIKE ? OR u.email LIKE ?)';
                params.push(`%${filters.search}%`, `%${filters.search}%`);
            }

            query += `
                GROUP BY u.id, u.name, u.email, u.role, u.created_at, u.updated_at
                ORDER BY u.name ASC
            `;

            db.all(query, params, (err, rows) => {
                if (err) {
                    console.error('Erro ao buscar usuários com estatísticas:', err);
                    reject(err);
                } else {
                    resolve(rows);
                }
            });
        });
    }

    // Verificar se email já existe (para validação)
    static async emailExists(email, excludeId = null) {
        return new Promise((resolve, reject) => {
            let query = 'SELECT COUNT(*) as count FROM users WHERE email = ?';
            const params = [email];

            if (excludeId) {
                query += ' AND id != ?';
                params.push(excludeId);
            }

            db.get(query, params, (err, row) => {
                if (err) {
                    console.error('Erro ao verificar email:', err);
                    reject(err);
                } else {
                    resolve(row.count > 0);
                }
            });
        });
    }

    // Atualizar último login
    static async updateLastLogin(id) {
        return new Promise((resolve, reject) => {
            const query = `
                UPDATE users 
                SET updated_at = datetime('now')
                WHERE id = ?
            `;

            db.run(query, [id], function(err) {
                if (err) {
                    console.error('Erro ao atualizar último login:', err);
                    reject(err);
                } else {
                    resolve({ success: true });
                }
            });
        });
    }
}

module.exports = User;