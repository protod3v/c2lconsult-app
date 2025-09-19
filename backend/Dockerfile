FROM oven/bun:latest

# Set working directory
WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy package files
COPY package.json bun.lockb ./

# Install dependencies
RUN bun install --frozen-lockfile

# Copy project files
COPY . .

# Expose port for Elysia
EXPOSE 8080

# Set environment to production
ENV NODE_ENV=production

# Start the application
CMD ["bun", "src/index.ts"]
