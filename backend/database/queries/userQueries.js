const { getDatabase } = require('../connection');

/**
 * Get user by ID
 */
const getUserById = async (id) => {
    return new Promise((resolve, reject) => {
        const db = getDatabase();
        const sql = `
            SELECT id, name, email, role, created_at, updated_at,
                   CASE WHEN role IS NOT NULL THEN 1 ELSE 0 END as active
            FROM users 
            WHERE id = ?
        `;
        
        db.get(sql, [id], (err, row) => {
            if (err) {
                reject(err);
            } else {
                resolve(row);
            }
        });
    });
};

/**
 * Get user by email
 */
const getUserByEmail = async (email) => {
    return new Promise((resolve, reject) => {
        const db = getDatabase();
        const sql = `
            SELECT id, name, email, password, role, created_at, updated_at,
                   CASE WHEN role IS NOT NULL THEN 1 ELSE 0 END as active
            FROM users 
            WHERE email = ?
        `;
        
        db.get(sql, [email], (err, row) => {
            if (err) {
                reject(err);
            } else {
                resolve(row);
            }
        });
    });
};

/**
 * Get all users with pagination
 */
const getAllUsers = async (options = {}) => {
    const {
        page = 1,
        limit = 10,
        search = '',
        role = '',
        sortBy = 'name',
        sortOrder = 'ASC'
    } = options;
    
    return new Promise((resolve, reject) => {
        const db = getDatabase();
        
        let whereClause = 'WHERE 1=1';
        const params = [];
        
        if (search) {
            whereClause += ' AND (name LIKE ? OR email LIKE ?)';
            params.push(`%${search}%`, `%${search}%`);
        }
        
        if (role) {
            whereClause += ' AND role = ?';
            params.push(role);
        }
        
        const offset = (page - 1) * limit;
        const orderClause = `ORDER BY ${sortBy} ${sortOrder}`;
        const limitClause = `LIMIT ? OFFSET ?`;
        
        const sql = `
            SELECT id, name, email, role, created_at, updated_at,
                   CASE WHEN role IS NOT NULL THEN 1 ELSE 0 END as active
            FROM users 
            ${whereClause}
            ${orderClause}
            ${limitClause}
        `;
        
        params.push(limit, offset);
        
        db.all(sql, params, (err, rows) => {
            if (err) {
                reject(err);
            } else {
                // Get total count
                const countSql = `SELECT COUNT(*) as total FROM users ${whereClause}`;
                const countParams = params.slice(0, -2); // Remove limit and offset
                
                db.get(countSql, countParams, (countErr, countRow) => {
                    if (countErr) {
                        reject(countErr);
                    } else {
                        resolve({
                            users: rows,
                            total: countRow.total,
                            page,
                            limit,
                            totalPages: Math.ceil(countRow.total / limit)
                        });
                    }
                });
            }
        });
    });
};

/**
 * Create new user
 */
const createUser = async (userData) => {
    return new Promise((resolve, reject) => {
        const db = getDatabase();
        const { name, email, password, role = 'user' } = userData;
        
        const sql = `
            INSERT INTO users (name, email, password, role, created_at, updated_at)
            VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        `;
        
        db.run(sql, [name, email, password, role], function(err) {
            if (err) {
                reject(err);
            } else {
                resolve({
                    id: this.lastID,
                    name,
                    email,
                    role,
                    active: 1
                });
            }
        });
    });
};

/**
 * Update user
 */
const updateUser = async (id, userData) => {
    return new Promise((resolve, reject) => {
        const db = getDatabase();
        const { name, email, role } = userData;
        
        const sql = `
            UPDATE users 
            SET name = ?, email = ?, role = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `;
        
        db.run(sql, [name, email, role, id], function(err) {
            if (err) {
                reject(err);
            } else if (this.changes === 0) {
                reject(new Error('User not found'));
            } else {
                resolve({ id, name, email, role });
            }
        });
    });
};

/**
 * Update user password
 */
const updateUserPassword = async (id, hashedPassword) => {
    return new Promise((resolve, reject) => {
        const db = getDatabase();
        
        const sql = `
            UPDATE users 
            SET password = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `;
        
        db.run(sql, [hashedPassword, id], function(err) {
            if (err) {
                reject(err);
            } else if (this.changes === 0) {
                reject(new Error('User not found'));
            } else {
                resolve({ success: true });
            }
        });
    });
};

/**
 * Delete user
 */
const deleteUser = async (id) => {
    return new Promise((resolve, reject) => {
        const db = getDatabase();
        
        const sql = 'DELETE FROM users WHERE id = ?';
        
        db.run(sql, [id], function(err) {
            if (err) {
                reject(err);
            } else if (this.changes === 0) {
                reject(new Error('User not found'));
            } else {
                resolve({ success: true });
            }
        });
    });
};

/**
 * Get user statistics
 */
const getUserStats = async () => {
    return new Promise((resolve, reject) => {
        const db = getDatabase();
        
        const sql = `
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) as admins,
                SUM(CASE WHEN role = 'user' THEN 1 ELSE 0 END) as users,
                COUNT(CASE WHEN created_at >= date('now', '-30 days') THEN 1 END) as recent
            FROM users
        `;
        
        db.get(sql, [], (err, row) => {
            if (err) {
                reject(err);
            } else {
                resolve(row);
            }
        });
    });
};

module.exports = {
    getUserById,
    getUserByEmail,
    getAllUsers,
    createUser,
    updateUser,
    updateUserPassword,
    deleteUser,
    getUserStats
};