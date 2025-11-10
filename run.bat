@echo off
echo Starting Vegetable Billing Software...
echo.
echo Installing dependencies...
pip install -r requirements.txt
echo.
echo Starting server...
python app.py
pause

