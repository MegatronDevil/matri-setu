"""
Vercel Serverless Function Entry Point for Matri-Setu FastAPI Backend
"""

import sys
import os

# Add backend directory and project root to Python module search path
current_dir = os.path.dirname(os.path.abspath(__file__))
parent_dir = os.path.abspath(os.path.join(current_dir, ".."))
backend_dir = os.path.join(parent_dir, "backend")

if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)
if parent_dir not in sys.path:
    sys.path.insert(0, parent_dir)

# Import the FastAPI application from backend/main.py
from main import app
