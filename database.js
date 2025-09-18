const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Caminho do banco de dados
const DB_PATH = path.join(__dirname, 'reservas.db');

// Criar conexão com o banco
function createConnection() {
    return new sqlite3.Database(DB_PATH, (err) => {
        if (err) {
            console.error('Erro ao conectar com o banco de dados:', err.message);
        } else {
            console.log('Conectado ao banco de dados SQLite.');
        }
    });
}

// Inicializar banco de dados
function initializeDatabase() {
    const db = createConnection();
    
    // Criar tabelas
    db.serialize(() => {
        // Tabela de usuários
        db.run(`CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            role TEXT DEFAULT 'user'
        )`);
        
        // Tabela de equipamentos
        db.run(`CREATE TABLE IF NOT EXISTS equipment (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            type TEXT,
            quantity INTEGER DEFAULT 1,
            available INTEGER DEFAULT 1
        )`);
        
        // Tabela de locais
        db.run(`CREATE TABLE IF NOT EXISTS locations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL
        )`);
        
        // Tabela de cursos
        db.run(`CREATE TABLE IF NOT EXISTS courses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL
        )`);
        
        // Tabela de solicitantes
        db.run(`CREATE TABLE IF NOT EXISTS requesters (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL
        )`);
        
        // Tabela de reservas
        db.run(`CREATE TABLE IF NOT EXISTS reservations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            date TEXT NOT NULL,
            start_time TEXT NOT NULL,
            end_time TEXT NOT NULL,
            equipment_type TEXT,
            equipment_name TEXT NOT NULL,
            location_id INTEGER,
            course_id INTEGER,
            requester_id INTEGER,
            observations TEXT,
            status TEXT DEFAULT 'pendente',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (location_id) REFERENCES locations (id),
            FOREIGN KEY (course_id) REFERENCES courses (id),
            FOREIGN KEY (requester_id) REFERENCES requesters (id)
        )`);
        
        console.log('Tabelas criadas com sucesso!');
    });
    
    return db;
}

// Inserir dados iniciais
function insertInitialData(db) {
    db.serialize(() => {
        // Inserir usuários iniciais
        const users = [
            { name: 'Admin', email: 'admin@example.com', password: '$2a$10$yfYkBC7Kv.LZJXBnhkFjS.6Vewpu9rZ7W/0JpzGS.ECZLbJSPYlAe', role: 'admin' },
            { name: 'João Silva', email: 'joao@example.com', password: '$2a$10$yfYkBC7Kv.LZJXBnhkFjS.6Vewpu9rZ7W/0JpzGS.ECZLbJSPYlAe', role: 'user' },
            { name: 'Ana Souza', email: 'ana@example.com', password: '$2a$10$yfYkBC7Kv.LZJXBnhkFjS.6Vewpu9rZ7W/0JpzGS.ECZLbJSPYlAe', role: 'user' }
        ];
        
        const userStmt = db.prepare('INSERT OR IGNORE INTO users (name, email, password, role) VALUES (?, ?, ?, ?)');
        users.forEach(user => {
            userStmt.run(user.name, user.email, user.password, user.role);
        });
        userStmt.finalize();
        
        // Inserir equipamentos iniciais
        const equipment = [
            { name: 'Notebook', type: 'notebook', quantity: 10, available: 8 },
            { name: 'iPad', type: 'ipad', quantity: 15, available: 13 },
            { name: 'Projetor', type: 'projector', quantity: 5, available: 4 },
            { name: 'Caixa de Som', type: 'sound-box', quantity: 3, available: 2 },
            { name: 'Empréstimos', type: 'loan', quantity: 20, available: 20 },
            { name: 'Sala', type: 'room', quantity: 8, available: 7 }
        ];
        
        const equipStmt = db.prepare('INSERT OR IGNORE INTO equipment (name, type, quantity, available) VALUES (?, ?, ?, ?)');
        equipment.forEach(equip => {
            equipStmt.run(equip.name, equip.type, equip.quantity, equip.available);
        });
        equipStmt.finalize();
        
        // Inserir locais iniciais
        const locations = [
            { name: 'Sala 101' },
            { name: 'Laboratório 3' },
            { name: 'Auditório' },
            { name: 'Biblioteca' },
            { name: 'Pátio' },
            { name: 'Sala 205' }
        ];
        
        const locationStmt = db.prepare('INSERT OR IGNORE INTO locations (name) VALUES (?)');
        locations.forEach(location => {
            locationStmt.run(location.name);
        });
        locationStmt.finalize();
        
        // Inserir cursos iniciais
        const courses = [
            { name: 'Informática' },
            { name: 'Design' },
            { name: 'Administração' },
            { name: 'Educação Física' },
            { name: 'Matemática' },
            { name: 'Literatura' }
        ];
        
        const courseStmt = db.prepare('INSERT OR IGNORE INTO courses (name) VALUES (?)');
        courses.forEach(course => {
            courseStmt.run(course.name);
        });
        courseStmt.finalize();
        
        // Inserir solicitantes iniciais
        const requesters = [
            { name: 'João Silva' },
            { name: 'Ana Souza' },
            { name: 'Carlos Santos' },
            { name: 'Maria Oliveira' },
            { name: 'Pedro Lima' },
            { name: 'Lucia Ferreira' }
        ];
        
        const requesterStmt = db.prepare('INSERT OR IGNORE INTO requesters (name) VALUES (?)');
        requesters.forEach(requester => {
            requesterStmt.run(requester.name);
        });
        requesterStmt.finalize();
        
        // Inserir reservas iniciais
        const reservations = [
            { date: '2023-06-01', start_time: '08:00', end_time: '10:00', equipment_name: 'Notebook', location_id: 1, course_id: 1, requester_id: 1, observations: 'Para apresentação', status: 'pendente' },
            { date: '2023-06-01', start_time: '14:00', end_time: '16:00', equipment_name: 'iPad', location_id: 2, course_id: 2, requester_id: 2, observations: 'Atividade em grupo', status: 'emprestado' },
            { date: '2023-06-05', start_time: '09:00', end_time: '11:00', equipment_name: 'Projetor', location_id: 3, course_id: 3, requester_id: 3, observations: null, status: 'devolvido' },
            { date: '2023-06-10', start_time: '13:00', end_time: '15:00', equipment_name: 'Caixa de Som', location_id: 5, course_id: 4, requester_id: 4, observations: 'Evento esportivo', status: 'pendente' },
            { date: '2023-06-15', start_time: '10:00', end_time: '12:00', equipment_name: 'Notebook', location_id: 6, course_id: 5, requester_id: 5, observations: 'Aula prática', status: 'emprestado' },
            { date: '2023-06-20', start_time: '15:00', end_time: '17:00', equipment_name: 'iPad', location_id: 4, course_id: 6, requester_id: 6, observations: null, status: 'pendente' }
        ];
        
        const reservationStmt = db.prepare('INSERT OR IGNORE INTO reservations (date, start_time, end_time, equipment_name, location_id, course_id, requester_id, observations, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
        reservations.forEach(reservation => {
            reservationStmt.run(reservation.date, reservation.start_time, reservation.end_time, reservation.equipment_name, reservation.location_id, reservation.course_id, reservation.requester_id, reservation.observations, reservation.status);
        });
        reservationStmt.finalize();
        
        console.log('Dados iniciais inseridos com sucesso!');
    });
}

module.exports = {
    createConnection,
    initializeDatabase,
    insertInitialData,
    DB_PATH
};