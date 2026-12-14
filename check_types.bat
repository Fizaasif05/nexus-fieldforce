@echo off
cd /d F:\nexus_fieldforce\apps\api
echo.
echo === API TypeCheck ===
call .\node_modules\.bin\tsc -p tsconfig.json --noEmit
set ERRORLEVEL_API=%ERRORLEVEL%

cd /d F:\nexus_fieldforce\apps\web
echo.
echo === Web TypeCheck ===
call .\node_modules\.bin\tsc -b
set ERRORLEVEL_WEB=%ERRORLEVEL%

echo.
echo API Exit Code: %ERRORLEVEL_API%
echo Web Exit Code: %ERRORLEVEL_WEB%

if %ERRORLEVEL_API% equ 0 (
    echo API typecheck: PASSED
) else (
    echo API typecheck: FAILED
)

if %ERRORLEVEL_WEB% equ 0 (
    echo Web typecheck: PASSED
) else (
    echo Web typecheck: FAILED
)