# Start UHID Lab Search Backend
# Runs the Flask API on port 5001

Write-Host "Starting UHID Lab Search Backend..." -ForegroundColor Green
Write-Host "API will be available at: http://localhost:5001" -ForegroundColor Cyan

# Check if virtual environment exists
if (Test-Path ".venv") {
    Write-Host "Activating virtual environment..." -ForegroundColor Yellow
    & ".venv\Scripts\Activate.ps1"
} else {
    Write-Host "Warning: Virtual environment not found at .venv" -ForegroundColor Yellow
}

# Start the backend
Set-Location backend
python uhid_search_api.py
