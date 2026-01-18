#!/bin/bash

# Stop and delete processes defined in the ecosystem config
pm2 stop ecosystem.config.cjs
pm2 delete ecosystem.config.cjs

echo "Services stopped."
