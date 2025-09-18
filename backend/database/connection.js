const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

// Caminho do banco de dados
const DB_PATH = path.join(__dirname, '../../config/reservas.db');

let db = null;

// Criar conexão com o banco
function createConnection() {
    return new Promise((resolve, reject) => {
        const database = new sqlite3.Database(DB_PATH, (err) => {
            if (err) {
                console.error('❌ Erro ao conectar com o banco de dados:', err.message);
                reject(err);
            } else {
                console.log('✅ Conectado ao banco de dados SQLite.');
                resolve(database);
            }
        });
    });
}

// Inicializar banco de dados
async function initializeDatabase() {
    try {
        db = await createConnection();
        await createTables();
        await insertInitialData();
        return db;
    } catch (error) {
        console.error('❌ Erro ao inicializar banco:', error);
        throw error;
    }
}

// Criar tabelas
function createTables() {
    return new Promise((resolve, reject) => {
        db.serialize(() => {
            // Tabela de usuários
            db.run(`CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                role TEXT DEFAULT 'user',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`);
            
            // Tabela de equipamentos
            db.run(`CREATE TABLE IF NOT EXISTS equipment (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                type TEXT NOT NULL,
                quantity INTEGER DEFAULT 1,
                available INTEGER DEFAULT 1,
                description TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`);
            
            // Tabela de locais
            db.run(`CREATE TABLE IF NOT EXISTS locations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                capacity INTEGER,
                description TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`);
            
            // Tabela de cursos
            db.run(`CREATE TABLE IF NOT EXISTS courses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                code TEXT UNIQUE,
                description TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`);
            
            // Tabela de solicitantes
            db.run(`CREATE TABLE IF NOT EXISTS requesters (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT,
                phone TEXT,
                department TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`);
            
            // Tabela de reservas
            db.run(`CREATE TABLE IF NOT EXISTS reservations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                equipment_id INTEGER,
                equipment_numbers TEXT,
                location_id INTEGER,
                course_id INTEGER,
                requester_id INTEGER,
                date TEXT NOT NULL,
                start_time TEXT NOT NULL,
                end_time TEXT NOT NULL,
                observations TEXT,
                status TEXT DEFAULT 'pending',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (id),
                FOREIGN KEY (equipment_id) REFERENCES equipment (id),
                FOREIGN KEY (location_id) REFERENCES locations (id),
                FOREIGN KEY (course_id) REFERENCES courses (id),
                FOREIGN KEY (requester_id) REFERENCES requesters (id)
            )`, (err) => {
                if (err) {
                    reject(err);
                } else {
                    console.log('✅ Tabelas criadas com sucesso.');
                    resolve();
                }
            });
        });
    });
}

// Inserir dados iniciais
async function insertInitialData() {
    try {
        // Verificar se já existem dados
        const userCount = await new Promise((resolve, reject) => {
            db.get('SELECT COUNT(*) as count FROM users', (err, row) => {
                if (err) reject(err);
                else resolve(row.count);
            });
        });
        
        if (userCount > 0) {
            console.log('📊 Dados iniciais já existem.');
            return;
        }
        
        console.log('📊 Inserindo dados iniciais...');
        
        // Hash da senha padrão
        const defaultPassword = await bcrypt.hash('123456', 10);
        
        // Inserir usuários
        const users = [
            { name: 'Administrador', email: 'admin@marista.edu.br', password: defaultPassword, role: 'admin' },
            { name: 'João Silva', email: 'joao@marista.edu.br', password: defaultPassword, role: 'user' },
            { name: 'Ana Souza', email: 'ana@marista.edu.br', password: defaultPassword, role: 'user' }
        ];
        
        for (const user of users) {
            await new Promise((resolve, reject) => {
                db.run('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
                    [user.name, user.email, user.password, user.role], (err) => {
                        if (err) reject(err);
                        else resolve();
                    });
            });
        }
        
        // Inserir equipamentos reais
        const equipment = [
            // Equipamentos de Informática
            { name: 'Notebook Dell Inspiron 15 3000', type: 'notebook', quantity: 25, available: 20, description: 'Intel Core i5, 8GB RAM, 256GB SSD' },
            { name: 'Notebook Lenovo ThinkPad E14', type: 'notebook', quantity: 15, available: 12, description: 'Intel Core i7, 16GB RAM, 512GB SSD' },
            { name: 'iPad Air 10.9"', type: 'tablet', quantity: 20, available: 18, description: 'iPad Air com Apple Pencil para atividades educacionais' },
            { name: 'Chromebook Acer CB314', type: 'notebook', quantity: 30, available: 25, description: 'Chromebook para navegação e aplicativos web' },
            
            // Equipamentos de Projeção
            { name: 'Projetor Epson PowerLite X41+', type: 'projetor', quantity: 12, available: 10, description: 'Projetor XGA 3600 lumens' },
            { name: 'Projetor BenQ MX550', type: 'projetor', quantity: 8, available: 6, description: 'Projetor XGA 3600 lumens com HDMI' },
            { name: 'Smart TV Samsung 65"', type: 'display', quantity: 6, available: 5, description: 'Smart TV 4K para apresentações' },
            
            // Equipamentos de Áudio
            { name: 'Caixa de Som JBL PartyBox 100', type: 'audio', quantity: 8, available: 7, description: 'Caixa amplificada com Bluetooth' },
            { name: 'Microfone Sem Fio Shure SM58', type: 'audio', quantity: 10, available: 8, description: 'Microfone profissional sem fio' },
            { name: 'Mesa de Som Yamaha MG10XU', type: 'audio', quantity: 4, available: 3, description: 'Mesa de som 10 canais com efeitos' },
            
            // Equipamentos de Laboratório
            { name: 'Microscópio Biológico Bioval L1000A', type: 'laboratorio', quantity: 15, available: 13, description: 'Microscópio binocular 1000x' },
            { name: 'Balança Analítica Shimadzu AY220', type: 'laboratorio', quantity: 6, available: 5, description: 'Balança de precisão 0.1mg' },
            { name: 'pHmetro Digital Hanna HI-2020', type: 'laboratorio', quantity: 8, available: 7, description: 'Medidor de pH digital portátil' },
            
            // Equipamentos Esportivos
            { name: 'Bola de Basquete Spalding NBA', type: 'esporte', quantity: 20, available: 18, description: 'Bola oficial de basquete' },
            { name: 'Bola de Vôlei Mikasa MVA200', type: 'esporte', quantity: 15, available: 14, description: 'Bola oficial de vôlei' },
            { name: 'Kit Tênis de Mesa Butterfly', type: 'esporte', quantity: 10, available: 9, description: 'Raquetes e bolas de tênis de mesa' },
            
            // Equipamentos de Fotografia
            { name: 'Câmera Canon EOS Rebel T7i', type: 'fotografia', quantity: 5, available: 4, description: 'Câmera DSLR com lente 18-55mm' },
            { name: 'Tripé Manfrotto Element MII', type: 'fotografia', quantity: 8, available: 7, description: 'Tripé profissional para câmeras' },
            { name: 'Iluminador LED Godox SL-60W', type: 'fotografia', quantity: 6, available: 5, description: 'Iluminador LED para estúdio' },
            
            // Equipamentos de Robótica
            { name: 'Kit LEGO Mindstorms EV3', type: 'robotica', quantity: 12, available: 10, description: 'Kit completo de robótica educacional' },
            { name: 'Arduino Uno R3 Starter Kit', type: 'robotica', quantity: 25, available: 22, description: 'Kit iniciante Arduino com sensores' },
            { name: 'Raspberry Pi 4 Model B', type: 'robotica', quantity: 20, available: 18, description: 'Computador single-board para projetos' }
        ];
        
        for (const equip of equipment) {
            await new Promise((resolve, reject) => {
                db.run('INSERT INTO equipment (name, type, quantity, available, description) VALUES (?, ?, ?, ?, ?)',
                    [equip.name, equip.type, equip.quantity, equip.available, equip.description], (err) => {
                        if (err) reject(err);
                        else resolve();
                    });
            });
        }
        
        console.log('✅ Dados iniciais inseridos com sucesso.');
        
    } catch (error) {
        console.error('❌ Erro ao inserir dados iniciais:', error);
        throw error;
    }
}

// Obter instância do banco
function getDatabase() {
    return db;
}

module.exports = {
    initializeDatabase,
    getDatabase,
    createConnection
};