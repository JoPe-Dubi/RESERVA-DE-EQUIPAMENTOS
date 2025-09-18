@echo off
echo ========================================
echo  Sistema de Reserva de Equipamentos
echo ========================================
echo.
echo Verificando Node.js...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERRO: Node.js nao encontrado!
    echo.
    echo Por favor, instale o Node.js:
    echo 1. Acesse https://nodejs.org/
    echo 2. Baixe a versao LTS
    echo 3. Execute o instalador
    echo 4. Reinicie o terminal
    echo.
    pause
    exit /b 1
)

echo Node.js encontrado!
echo.
echo Iniciando servidor...
echo.
echo Frontend: http://localhost:3001
echo API: http://localhost:3001/api
echo Health: http://localhost:3001/health
echo.
echo Usuario padrao:
echo Email: admin@sistema.com
echo Senha: admin123
echo.
echo Pressione Ctrl+C para parar o servidor
echo ========================================
echo.

cd /d "%~dp0backend"
node server.js

echo.
echo Servidor finalizado.
pause