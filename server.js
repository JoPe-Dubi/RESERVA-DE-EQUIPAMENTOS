// Servidor backend para o sistema de reservas com SQLite
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { createConnection, initializeDatabase, insertInitialData } = require('./database');

// Chave secreta para JWT - em produção, use variáveis de ambiente
const JWT_SECRET = 'sua_chave_secreta_aqui';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '/')));

// Inicializar banco de dados
const db = initializeDatabase();
insertInitialData(db);

// Middleware de autenticação
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (token == null) return res.sendStatus(401);
    
    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
}

// Rotas de autenticação
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    
    db.get('SELECT * FROM users WHERE email = ?', [email], async (err, user) => {
        if (err) {
            return res.status(500).json({ error: 'Erro interno do servidor' });
        }
        
        if (!user) {
            return res.status(401).json({ error: 'Credenciais inválidas' });
        }
        
        try {
            const validPassword = await bcrypt.compare(password, user.password);
            if (!validPassword) {
                return res.status(401).json({ error: 'Credenciais inválidas' });
            }
            
            const token = jwt.sign(
                { id: user.id, email: user.email, role: user.role },
                JWT_SECRET,
                { expiresIn: '24h' }
            );
            
            res.json({
                token,
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    role: user.role
                }
            });
        } catch (error) {
            res.status(500).json({ error: 'Erro interno do servidor' });
        }
    });
});

// Rotas de reservas
app.get('/api/reservations', (req, res) => {
    const query = `
        SELECT r.*, l.name as location_name, c.name as course_name, req.name as requester_name
        FROM reservations r
        LEFT JOIN locations l ON r.location_id = l.id
        LEFT JOIN courses c ON r.course_id = c.id
        LEFT JOIN requesters req ON r.requester_id = req.id
        ORDER BY r.date, r.start_time
    `;
    
    db.all(query, [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: 'Erro ao buscar reservas' });
        }
        
        // Formatar dados para compatibilidade com o frontend
        const reservations = rows.map(row => ({
            id: row.id,
            date: row.date,
            time: `${row.start_time} - ${row.end_time}`,
            equipment: row.equipment_name,
            user: row.requester_name,
            local: row.location_name,
            curso: row.course_name,
            observations: row.observations,
            status: row.status,
            startTime: row.start_time,
            endTime: row.end_time,
            equipmentType: row.equipment_type,
            equipmentName: row.equipment_name,
            location: row.location_name,
            course: row.course_name,
            requester: row.requester_name,
            createdAt: row.created_at
        }));
        
        res.json(reservations);
    });
});

app.post('/api/reservations', (req, res) => {
    const {
        date,
        startTime,
        endTime,
        equipmentType,
        equipmentName,
        location,
        course,
        requester,
        observations
    } = req.body;
    
    // Buscar IDs das entidades relacionadas
    db.get('SELECT id FROM locations WHERE name = ?', [location], (err, locationRow) => {
        if (err) {
            return res.status(500).json({ error: 'Erro ao buscar local' });
        }
        
        db.get('SELECT id FROM courses WHERE name = ?', [course], (err, courseRow) => {
            if (err) {
                return res.status(500).json({ error: 'Erro ao buscar curso' });
            }
            
            db.get('SELECT id FROM requesters WHERE name = ?', [requester], (err, requesterRow) => {
                if (err) {
                    return res.status(500).json({ error: 'Erro ao buscar solicitante' });
                }
                
                const locationId = locationRow ? locationRow.id : null;
                const courseId = courseRow ? courseRow.id : null;
                const requesterId = requesterRow ? requesterRow.id : null;
                
                // Inserir nova reserva
                const insertQuery = `
                    INSERT INTO reservations (
                        date, start_time, end_time, equipment_type, equipment_name,
                        location_id, course_id, requester_id, observations, status
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pendente')
                `;
                
                db.run(insertQuery, [
                    date, startTime, endTime, equipmentType, equipmentName,
                    locationId, courseId, requesterId, observations
                ], function(err) {
                    if (err) {
                        return res.status(500).json({ error: 'Erro ao criar reserva' });
                    }
                    
                    res.json({
                        id: this.lastID,
                        success: true,
                        message: 'Reserva criada com sucesso'
                    });
                });
            });
        });
    });
});

app.put('/api/reservations/:id/status', (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    
    db.run('UPDATE reservations SET status = ? WHERE id = ?', [status, id], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Erro ao atualizar status da reserva' });
        }
        
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Reserva não encontrada' });
        }
        
        res.json({ success: true, message: 'Status atualizado com sucesso' });
    });
});

// Rotas de equipamentos
app.get('/api/equipment', (req, res) => {
    db.all('SELECT * FROM equipment ORDER BY name', [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: 'Erro ao buscar equipamentos' });
        }
        res.json(rows);
    });
});

app.post('/api/equipment', (req, res) => {
    const { name, type, quantity, available } = req.body;
    
    db.run('INSERT INTO equipment (name, type, quantity, available) VALUES (?, ?, ?, ?)',
        [name, type, quantity || 1, available || 1], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Erro ao criar equipamento' });
        }
        
        res.json({
            id: this.lastID,
            success: true,
            message: 'Equipamento criado com sucesso'
        });
    });
});

app.put('/api/equipment/:id', (req, res) => {
    const { id } = req.params;
    const { name, type, quantity, available } = req.body;
    
    db.run('UPDATE equipment SET name = ?, type = ?, quantity = ?, available = ? WHERE id = ?',
        [name, type, quantity, available, id], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Erro ao atualizar equipamento' });
        }
        
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Equipamento não encontrado' });
        }
        
        res.json({ success: true, message: 'Equipamento atualizado com sucesso' });
    });
});

app.delete('/api/equipment/:id', (req, res) => {
    const { id } = req.params;
    
    db.run('DELETE FROM equipment WHERE id = ?', [id], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Erro ao excluir equipamento' });
        }
        
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Equipamento não encontrado' });
        }
        
        res.json({ success: true, message: 'Equipamento excluído com sucesso' });
    });
});

// Rotas de locais
app.get('/api/locations', (req, res) => {
    db.all('SELECT * FROM locations ORDER BY name', [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: 'Erro ao buscar locais' });
        }
        res.json(rows);
    });
});

app.post('/api/locations', (req, res) => {
    const { name } = req.body;
    
    db.run('INSERT INTO locations (name) VALUES (?)', [name], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Erro ao criar local' });
        }
        
        res.json({
            id: this.lastID,
            success: true,
            message: 'Local criado com sucesso'
        });
    });
});

app.put('/api/locations/:id', (req, res) => {
    const { id } = req.params;
    const { name } = req.body;
    
    db.run('UPDATE locations SET name = ? WHERE id = ?', [name, id], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Erro ao atualizar local' });
        }
        
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Local não encontrado' });
        }
        
        res.json({ success: true, message: 'Local atualizado com sucesso' });
    });
});

app.delete('/api/locations/:id', (req, res) => {
    const { id } = req.params;
    
    db.run('DELETE FROM locations WHERE id = ?', [id], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Erro ao excluir local' });
        }
        
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Local não encontrado' });
        }
        
        res.json({ success: true, message: 'Local excluído com sucesso' });
    });
});

// Rotas de cursos
app.get('/api/courses', (req, res) => {
    db.all('SELECT * FROM courses ORDER BY name', [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: 'Erro ao buscar cursos' });
        }
        res.json(rows);
    });
});

app.post('/api/courses', (req, res) => {
    const { name } = req.body;
    
    db.run('INSERT INTO courses (name) VALUES (?)', [name], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Erro ao criar curso' });
        }
        
        res.json({
            id: this.lastID,
            success: true,
            message: 'Curso criado com sucesso'
        });
    });
});

app.put('/api/courses/:id', (req, res) => {
    const { id } = req.params;
    const { name } = req.body;
    
    db.run('UPDATE courses SET name = ? WHERE id = ?', [name, id], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Erro ao atualizar curso' });
        }
        
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Curso não encontrado' });
        }
        
        res.json({ success: true, message: 'Curso atualizado com sucesso' });
    });
});

app.delete('/api/courses/:id', (req, res) => {
    const { id } = req.params;
    
    db.run('DELETE FROM courses WHERE id = ?', [id], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Erro ao excluir curso' });
        }
        
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Curso não encontrado' });
        }
        
        res.json({ success: true, message: 'Curso excluído com sucesso' });
    });
});

// Rotas de solicitantes
app.get('/api/requesters', (req, res) => {
    db.all('SELECT * FROM requesters ORDER BY name', [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: 'Erro ao buscar solicitantes' });
        }
        res.json(rows);
    });
});

app.post('/api/requesters', (req, res) => {
    const { name } = req.body;
    
    db.run('INSERT INTO requesters (name) VALUES (?)', [name], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Erro ao criar solicitante' });
        }
        
        res.json({
            id: this.lastID,
            success: true,
            message: 'Solicitante criado com sucesso'
        });
    });
});

app.put('/api/requesters/:id', (req, res) => {
    const { id } = req.params;
    const { name } = req.body;
    
    db.run('UPDATE requesters SET name = ? WHERE id = ?', [name, id], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Erro ao atualizar solicitante' });
        }
        
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Solicitante não encontrado' });
        }
        
        res.json({ success: true, message: 'Solicitante atualizado com sucesso' });
    });
});

app.delete('/api/requesters/:id', (req, res) => {
    const { id } = req.params;
    
    db.run('DELETE FROM requesters WHERE id = ?', [id], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Erro ao excluir solicitante' });
        }
        
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Solicitante não encontrado' });
        }
        
        res.json({ success: true, message: 'Solicitante excluído com sucesso' });
    });
});

// Rota para servir arquivos estáticos
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'login.html'));
});

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
    console.log(`Acesse: http://localhost:${PORT}`);
});

// Fechar conexão com o banco ao encerrar o processo
process.on('SIGINT', () => {
    db.close((err) => {
        if (err) {
            console.error('Erro ao fechar o banco de dados:', err.message);
        } else {
            console.log('Conexão com o banco de dados fechada.');
        }
        process.exit(0);
    });
});