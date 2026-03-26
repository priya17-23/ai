#!/bin/bash
# ═══════════════════════════════════════════════════
#  Ankitha Beauty Zone — ABZ USHA
#  One-command Setup & Start Script
# ═══════════════════════════════════════════════════

GREEN='\033[0;32m'
GOLD='\033[0;33m'
RED='\033[0;31m'
NC='\033[0m'

echo ""
echo -e "${GOLD}  ╔═══════════════════════════════════════╗"
echo -e "  ║   🌸  ANKITHA BEAUTY ZONE  🌸         ║"
echo -e "  ║      ABZ USHA · Bhogadi, Mysuru       ║"
echo -e "  ╚═══════════════════════════════════════╝${NC}"
echo ""

# Check Node.js
if ! command -v node &> /dev/null; then
  echo -e "${RED}❌ Node.js not found. Please install Node.js 18+ from https://nodejs.org${NC}"
  exit 1
fi

echo -e "${GREEN}✅ Node.js $(node -v) found${NC}"

# Install dependencies
echo ""
echo -e "${GOLD}📦 Installing dependencies...${NC}"
npm install

if [ $? -ne 0 ]; then
  echo -e "${RED}❌ npm install failed. Check your internet connection.${NC}"
  exit 1
fi

echo -e "${GREEN}✅ Dependencies installed${NC}"

# Create required directories
mkdir -p uploads/makeup uploads/mehandi uploads/bridal uploads/hair uploads/skin uploads/payments data

echo -e "${GREEN}✅ Upload folders created${NC}"

# Start the server
echo ""
echo -e "${GOLD}🚀 Starting Ankitha Beauty Zone server...${NC}"
echo ""
echo -e "  🌐 Website:   ${GREEN}http://localhost:3000${NC}"
echo -e "  👩‍💼 Admin:     ${GREEN}http://localhost:3000/admin.html${NC}"
echo -e "  🔑 Login:     ${GOLD}admin / abz@2025${NC}"
echo -e "  📱 API:       ${GREEN}http://localhost:3000/api/health${NC}"
echo ""
echo -e "${GOLD}  Press Ctrl+C to stop the server${NC}"
echo ""

node backend/server.js
