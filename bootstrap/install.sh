#!/bin/bash

# Personal CLI Toolbox - Bootstrap Installation Script
# This script sets up the development environment and installs dependencies

set -e

echo "🚀 Setting up Personal CLI Toolbox..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

echo "✅ Node.js and npm are installed"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Install TypeScript globally if not already installed
if ! command -v tsc &> /dev/null; then
    echo "🔧 Installing TypeScript globally..."
    npm install -g typescript
fi

# Build the project
echo "🔨 Building the project..."
npm run build

echo "✅ Setup complete! Your Personal CLI Toolbox is ready to use."
echo "📖 Run 'npm run help' to see available commands."
