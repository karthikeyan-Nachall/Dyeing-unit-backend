FROM node:20-bullseye-slim

WORKDIR /app

# Install fonts and build dependencies for canvas
RUN apt-get update && apt-get install -y \
    fonts-dejavu-core \
    fonts-dejavu \
    fontconfig \
    && rm -rf /var/lib/apt/lists/*

# Copy only package files first
COPY package*.json ./

# Install dependencies (production mode)
RUN npm install --production

# Now copy the rest of the source code
COPY . .

CMD ["node","dist/index.js"]
