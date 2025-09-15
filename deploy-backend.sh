#!/bin/bash

# Backend Deployment Script for Akku Ka Chasma
# This script handles all common deployment issues

set -e  # Exit on any error

echo "🚀 Starting Backend Deployment..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    print_error "package.json not found. Please run this script from the backend directory."
    exit 1
fi

print_status "Current directory: $(pwd)"
print_status "Node version: $(node --version)"
print_status "PNPM version: $(pnpm --version 2>/dev/null || echo 'PNPM not installed')"

# Step 1: Stash any local changes
print_status "Stashing any local changes..."
git stash push -m "Auto-stash before deployment $(date)" || true

# Step 2: Remove problematic files
print_status "Removing problematic files..."
rm -f watermark-info.json
rm -rf dist
rm -rf node_modules/.cache

# Step 3: Fetch latest changes
print_status "Fetching latest changes from remote..."
git fetch origin

# Step 4: Check current branch
CURRENT_BRANCH=$(git branch --show-current)
print_status "Current branch: $CURRENT_BRANCH"

# Step 5: Pull latest changes
print_status "Pulling latest changes..."
if git pull origin $CURRENT_BRANCH; then
    print_success "Successfully pulled latest changes"
else
    print_error "Failed to pull changes. Please check your git status."
    exit 1
fi

# Step 6: Check for conflicts
if git status --porcelain | grep -q "^UU"; then
    print_error "Merge conflicts detected. Please resolve them manually."
    git status
    exit 1
fi

# Step 7: Install dependencies
print_status "Installing dependencies..."
if pnpm install; then
    print_success "Dependencies installed successfully"
else
    print_error "Failed to install dependencies"
    exit 1
fi

# Step 8: Generate Prisma client
print_status "Generating Prisma client..."
if npx prisma generate; then
    print_success "Prisma client generated successfully"
else
    print_error "Failed to generate Prisma client"
    exit 1
fi

# Step 9: Run database migrations (if any)
print_status "Running database migrations..."
if npx prisma db push; then
    print_success "Database migrations completed"
else
    print_warning "Database migrations failed or no changes needed"
fi

# Step 10: Build the application
print_status "Building the application..."
if pnpm run build; then
    print_success "Application built successfully"
else
    print_error "Build failed"
    exit 1
fi

# Step 11: Check if PM2 is installed
if ! command -v pm2 &> /dev/null; then
    print_warning "PM2 not found. Installing PM2..."
    npm install -g pm2
fi

# Step 12: Restart PM2 process
print_status "Restarting PM2 process..."
if pm2 restart akkukachasma_be; then
    print_success "PM2 process restarted successfully"
else
    print_warning "PM2 restart failed. Trying to start new process..."
    pm2 start dist/main.js --name "akkukachasma_be"
fi

# Step 13: Check PM2 status
print_status "Checking PM2 status..."
pm2 status

# Step 14: Run performance optimization script
print_status "Running performance optimization analysis..."
if node optimize-performance.js; then
    print_success "Performance analysis completed"
else
    print_warning "Performance analysis failed or not available"
fi

# Step 15: Restore stashed changes if any
if git stash list | grep -q "Auto-stash before deployment"; then
    print_status "Restoring stashed changes..."
    git stash pop || true
fi

# Step 16: Final verification
print_status "Performing final verification..."
if [ -d "dist" ]; then
    print_success "Build directory exists"
else
    print_error "Build directory not found"
    exit 1
fi

# Check if the application is running
if pm2 list | grep -q "akkukachasma_be.*online"; then
    print_success "Application is running successfully"
else
    print_error "Application is not running properly"
    pm2 logs akkukachasma_be --lines 10
    exit 1
fi

# Test API endpoints
print_status "Testing API endpoints..."
if curl -s http://localhost:3001/health > /dev/null 2>&1; then
    print_success "API health check passed"
else
    print_warning "API health check failed (this might be normal if health endpoint doesn't exist)"
fi

print_success "🎉 Backend deployment completed successfully!"
print_status "Your backend should now be running with the latest changes."

# Show recent logs
print_status "Recent application logs:"
pm2 logs akkukachasma_be --lines 5

echo ""
print_status "Next steps:"
echo "1. Test the newsletter subscription API"
echo "2. Check the admin panel for stock display"
echo "3. Verify that all API endpoints are working"
echo "4. Monitor the application logs for any errors"

# Show environment information
echo ""
print_status "Environment Information:"
echo "Node version: $(node --version)"
echo "NPM version: $(npm --version)"
echo "PNPM version: $(pnpm --version 2>/dev/null || echo 'Not installed')"
echo "PM2 version: $(pm2 --version 2>/dev/null || echo 'Not installed')"
echo "Current directory: $(pwd)"
echo "Build directory: $(ls -la dist/ 2>/dev/null || echo 'Not found')" 