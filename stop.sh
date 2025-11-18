#!/bin/bash

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m'

echo "Stopping Dyeing Unit Backend..."

if lsof -ti:3001 > /dev/null 2>&1; then
    lsof -ti:3001 | xargs kill -9 2>/dev/null
    echo -e "${GREEN}Backend stopped successfully!${NC}"
else
    echo -e "${RED}No backend process found on port 3001${NC}"
fi


