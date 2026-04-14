#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo "╔════════════════════════════════════════╗"
echo "║   Dyeing Unit Backend Setup Script    ║"
echo "╚════════════════════════════════════════╝"
echo ""

# Check if Docker is installed
if command -v docker &> /dev/null; then
    echo -e "${GREEN}✓${NC} Docker is installed"
    
    echo ""
    echo -e "${YELLOW}Starting PostgreSQL with Docker...${NC}"
    docker-compose up -d
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✓${NC} PostgreSQL container started successfully"
        
        # Wait for PostgreSQL to be ready
        echo -e "${YELLOW}Waiting for PostgreSQL to be ready...${NC}"
        sleep 5
        
        echo ""
        echo -e "${YELLOW}Running database migrations...${NC}"
        npm run migrate
        
        if [ $? -eq 0 ]; then
            echo -e "${GREEN}✓${NC} Database migrations completed"
            echo ""
            echo -e "${GREEN}╔════════════════════════════════════════╗${NC}"
            echo -e "${GREEN}║   Setup completed successfully! ✓      ║${NC}"
            echo -e "${GREEN}╚════════════════════════════════════════╝${NC}"
            echo ""
            echo "You can now start the server with:"
            echo -e "${YELLOW}npm run dev${NC}"
        else
            echo -e "${RED}✗${NC} Migration failed. Please check your database connection."
        fi
    else
        echo -e "${RED}✗${NC} Failed to start PostgreSQL container"
    fi
else
    echo -e "${RED}✗${NC} Docker is not installed"
    echo ""
    echo "Please install Docker or set up PostgreSQL manually."
    echo "See SETUP_GUIDE.md for instructions."
fi


