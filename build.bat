@echo off
cd /d c:\coffee_fc_g3
call mvnw clean package -DskipTests -q
if %errorlevel% equ 0 (
    echo Build successful
) else (
    echo Build failed with code %errorlevel%
)
