# Sistema de Reservas com SQLite

Este sistema de reservas foi atualizado para usar SQLite como banco de dados, tornando-o 100% funcional.

## Pré-requisitos

Antes de executar o sistema, você precisa instalar o Node.js:

1. **Baixe e instale o Node.js:**
   - Acesse: https://nodejs.org/
   - Baixe a versão LTS (recomendada)
   - Execute o instalador e siga as instruções
   - Reinicie o terminal após a instalação

2. **Verifique a instalação:**
   ```bash
   node --version
   npm --version
   ```

## Instalação das Dependências

Após instalar o Node.js, execute os seguintes comandos no terminal:

```bash
# Instalar as dependências do projeto
npm install
```

## Estrutura do Banco de Dados

O sistema agora utiliza SQLite com as seguintes tabelas:

- **users**: Usuários do sistema (admin e usuários regulares)
- **equipment**: Equipamentos disponíveis para reserva
- **locations**: Locais onde os equipamentos podem ser utilizados
- **courses**: Cursos disponíveis no sistema
- **requesters**: Pessoas que podem fazer solicitações
- **reservations**: Reservas realizadas no sistema

## Funcionalidades Principais

### Controle de Empréstimos ✨
- **Filtro Automático**: Equipamentos emprestados não aparecem na lista de equipamentos disponíveis para nova reserva
- **Cálculo Dinâmico**: Disponibilidade real calculada automaticamente baseada nas reservas ativas
- **Interface Intuitiva**: Lista de seleção mostra quantidade disponível de cada equipamento

### Outras Funcionalidades
- Autenticação de usuários (admin e usuários regulares)
- Gerenciamento completo de equipamentos
- Sistema de reservas com controle de disponibilidade
- Dashboard administrativo com relatórios
- Interface responsiva

## Como Executar

1. **Iniciar o servidor:**
   ```bash
   node server.js
   ```

2. **Acessar o sistema:**
   - Abra seu navegador
   - Acesse: http://localhost:3000

## Funcionalidades Implementadas

### ✅ Concluído
- ✅ Sistema de login com autenticação JWT
- ✅ Banco de dados SQLite com todas as tabelas
- ✅ CRUD completo para:
  - Reservas (com campo de observações)
  - Equipamentos
  - Locais
  - Cursos
  - Solicitantes
- ✅ Interface de reservas com calendário
- ✅ Relatórios com filtros
- ✅ Painel administrativo
- ✅ Campo de observações em reservas

### 🔧 Melhorias Implementadas
- **Banco de dados persistente**: Dados não são mais perdidos ao reiniciar o servidor
- **Relacionamentos**: Tabelas relacionadas com chaves estrangeiras
- **Performance**: Consultas otimizadas com SQLite
- **Integridade**: Validações no banco de dados
- **Observações**: Campo implementado em todo o sistema

## Credenciais de Acesso

### Administrador
- **Email**: admin@example.com
- **Senha**: admin123

### Administrador (Correia)
- **Email**: correia.farias@maristabrasil.org
- **Senha**: Marista@0503

### Usuários de Teste
- **Email**: joao@example.com | **Senha**: joao123
- **Email**: ana@example.com | **Senha**: ana123

## API Endpoints

### Autenticação
- `POST /api/login` - Login do usuário

### Reservas
- `GET /api/reservations` - Listar todas as reservas
- `POST /api/reservations` - Criar nova reserva
- `PUT /api/reservations/:id/status` - Atualizar status da reserva

### Equipamentos
- `GET /api/equipment` - Listar equipamentos
- `POST /api/equipment` - Criar equipamento
- `PUT /api/equipment/:id` - Atualizar equipamento
- `DELETE /api/equipment/:id` - Excluir equipamento

### Locais
- `GET /api/locations` - Listar locais
- `POST /api/locations` - Criar local
- `PUT /api/locations/:id` - Atualizar local
- `DELETE /api/locations/:id` - Excluir local

### Cursos
- `GET /api/courses` - Listar cursos
- `POST /api/courses` - Criar curso
- `PUT /api/courses/:id` - Atualizar curso
- `DELETE /api/courses/:id` - Excluir curso

### Solicitantes
- `GET /api/requesters` - Listar solicitantes
- `POST /api/requesters` - Criar solicitante
- `PUT /api/requesters/:id` - Atualizar solicitante
- `DELETE /api/requesters/:id` - Excluir solicitante

## Arquivos Principais

- `server.js` - Servidor principal com todas as rotas da API
- `database.js` - Configuração e inicialização do banco SQLite
- `package.json` - Dependências do projeto
- `login.html` - Página de login
- `reserva.html` - Página de criação de reservas
- `calendario.html` - Página do calendário
- `admin.html` - Painel administrativo
- `relatorio.html` - Página de relatórios

## Banco de Dados

O arquivo do banco SQLite (`reservations.db`) será criado automaticamente na primeira execução do servidor.

## Suporte

Para dúvidas ou problemas:
1. Verifique se o Node.js está instalado corretamente
2. Certifique-se de que todas as dependências foram instaladas
3. Verifique se a porta 3000 está disponível
4. Consulte os logs do servidor para identificar erros

---

**Sistema 100% funcional com SQLite implementado!** 🎉