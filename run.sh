#!/bin/bash

# Daily Spending - Run Script
# This script starts both the backend and frontend servers

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}Starting Daily Spending Application...${NC}\n"

# Function to cleanup processes on exit
cleanup() {
    echo -e "\n${YELLOW}Shutting down servers...${NC}"
    kill $BACKEND_PID 2>/dev/null
    kill $FRONTEND_PID 2>/dev/null
    wait
    echo -e "${GREEN}Servers stopped.${NC}"
    exit 0
}

# Set trap to cleanup on Ctrl+C
trap cleanup SIGINT SIGTERM

# Start backend server
echo -e "${GREEN}Starting Go backend server...${NC}"
cd /Users/mbteamlead/projects/daily-spending/back-end
go run main.go &
BACKEND_PID=$!

# Wait a moment for backend to start
sleep 2

# Start frontend server
echo -e "${GREEN}Starting React frontend server...${NC}"
cd /Users/mbteamlead/projects/daily-spending/web
npm run dev &
FRONTEND_PID=$!

echo -e "\n${BLUE}========================================${NC}"
echo -e "${GREEN}Backend running at:  http://localhost:8080${NC}"
echo -e "${GREEN}Frontend running at: http://localhost:5173${NC}"
echo -e "${BLUE}========================================${NC}"
echo -e "\n${YELLOW}Press Ctrl+C to stop both servers${NC}\n"

# Wait for both processes
wait
