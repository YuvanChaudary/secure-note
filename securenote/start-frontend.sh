#!/bin/bash

# Quick start script for SecureNote frontend in development mode

echo "Starting SecureNote Frontend..."
echo ""
echo "Frontend will be available at: http://localhost:3000"
echo ""

cd frontend

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install
fi

echo ""
echo "Starting Vite dev server..."
npm run dev
