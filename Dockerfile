# Video Merge Server - Production Dockerfile
FROM node:18-alpine

# Install FFmpeg and other required packages
RUN apk add --no-cache \
    ffmpeg \
    && ffmpeg -version

# Create app directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install --production && \
    npm cache clean --force

# Copy application code
COPY server.js ./

# Create necessary directories with proper permissions
RUN mkdir -p downloads outputs temp && \
    chown -R node:node downloads outputs temp && \
    chmod -R 755 downloads outputs temp

# Expose port (will be overridden by platform env var)
EXPOSE 3000

# Add healthcheck
HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
  CMD node -e "const http=require('http');const port=process.env.PORT||3000;http.get(\`http://localhost:\${port}/health\`,(r)=>{process.exit(r.statusCode===200?0:1)});"

# Run as non-root user for security
USER node

# Start server
CMD ["node", "server.js"]
