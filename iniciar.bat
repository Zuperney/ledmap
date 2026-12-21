@echo off
cd /d "%~dp0"
cls

echo.
echo  ==========================================
echo    LED MAP  ^|  Aplicativo de janela
echo  ==========================================
echo.
echo    Gerando a aplicacao e abrindo a janela do Led Map.
echo    Pra testar no celular pela rede Wi-Fi, use o iniciar-rede.bat.
echo.

rem Node.js precisa estar instalado (https://nodejs.org).
where npm >nul 2>nul
if errorlevel 1 (
  echo  Node.js nao encontrado. Instale em https://nodejs.org e abra de novo.
  echo.
  pause
  exit /b 1
)

rem Primeira execucao: instala dependencias se a pasta node_modules nao existir.
if not exist "node_modules" (
  echo  Instalando dependencias pela primeira vez, aguarde...
  echo.
  call npm install
  echo.
)

rem Gera a versao atual e abre a janela (Electron). Nao abre o navegador.
call npm run desktop
if errorlevel 1 (
  echo.
  echo  Algo deu errado ao abrir. Veja a mensagem acima.
  pause
)
