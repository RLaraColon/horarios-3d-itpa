@echo off
title Sistema 3D de Horarios - ITPA (Servidor Local)
cd /d "%~dp0"

set "PORT=8080"
set "URL=http://localhost:%PORT%"

echo ============================================================
echo   Sistema 3D de Horarios - IT Pabellon de Arteaga (ITPA)
echo   Periodo: Enero-Junio 2027
echo ============================================================
echo.

where python >nul 2>nul
if %errorlevel%==0 (
    echo Iniciando servidor local con Python en %URL% ...
    echo No cierres esta ventana mientras uses la aplicacion.
    echo Para detener el servidor, cierra esta ventana o presiona Ctrl+C.
    echo.
    start /b "" cmd /c "timeout /t 1 /nobreak >nul & start "" "%URL%""
    python -m http.server %PORT%
    goto :end
)

where py >nul 2>nul
if %errorlevel%==0 (
    echo Iniciando servidor local con Python Launcher en %URL% ...
    echo No cierres esta ventana mientras uses la aplicacion.
    echo Para detener el servidor, cierra esta ventana o presiona Ctrl+C.
    echo.
    start /b "" cmd /c "timeout /t 1 /nobreak >nul & start "" "%URL%""
    py -m http.server %PORT%
    goto :end
)

where npx >nul 2>nul
if %errorlevel%==0 (
    echo Iniciando servidor local con Node.js ^(serve^) en %URL% ...
    echo No cierres esta ventana mientras uses la aplicacion.
    echo Para detener el servidor, cierra esta ventana o presiona Ctrl+C.
    echo.
    start /b "" cmd /c "timeout /t 2 /nobreak >nul & start "" "%URL%""
    npx --yes serve -l %PORT% .
    goto :end
)

echo [ERROR] No se encontro Python ni Node.js en el sistema.
echo Instala Python ^(https://www.python.org/^) o Node.js ^(https://nodejs.org/^)
echo para ejecutar el servidor local.
echo.
pause

:end
