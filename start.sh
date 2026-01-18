#!/bin/bash

# Check if PM2 is installed
if ! command -v pm2 &> /dev/null; then
    echo "PM2 not found. Installing..."
    npm install -g pm2
fi

# Start services using PM2
echo "Starting services with PM2..."
pm2 start ecosystem.config.cjs

# Save current process list
pm2 save

echo "Services started successfully!"
echo "Use 'pm2 list' to check status"
echo "Use 'pm2 logs' to view logs"
echo "Use './stop.sh' to stop services"
