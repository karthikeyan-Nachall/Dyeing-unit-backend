#!/bin/bash

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m'

echo "Starting Dyeing Unit Backend..."

# Kill any existing process on port 3001
if lsof -ti:3001 > /dev/null 2>&1; then
    echo -e "${RED}Port 3001 is in use. Killing existing process...${NC}"
    lsof -ti:3001 | xargs kill -9 2>/dev/null
    sleep 2
fi

# Start the backend
echo -e "${GREEN}Starting backend on port 3001...${NC}"
npm run dev


