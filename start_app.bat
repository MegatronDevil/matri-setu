@echo off
echo ========================================================
echo   MATRI-SETU: Maternal Healthcare Coordination Platform
echo ========================================================
echo Starting Backend (FastAPI on Port 8000)...
start "Matri-Setu Backend" cmd /k "cd backend && python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload"

echo Starting Frontend (Next.js on Port 3000)...
start "Matri-Setu Frontend" cmd /k "cd frontend && npm run dev"

echo.
echo Application launching:
echo   - Frontend: http://localhost:3000
echo   - Backend API Docs: http://localhost:8000/docs
echo.
pause
