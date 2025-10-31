#!/bin/bash

# Build Lambda package with minimal size
set -e

echo "Building Lambda package..."

# Clean previous build
rm -rf .lambda-package
mkdir -p .lambda-package

# Build with Vite
echo "Building with Vite..."
npm run build

# Copy only necessary files
echo "Copying necessary files..."
cp -r dist .lambda-package/
cp -r prisma .lambda-package/

# Copy only Prisma client from node_modules
echo "Copying Prisma client..."
mkdir -p .lambda-package/node_modules/@prisma
mkdir -p .lambda-package/node_modules/.prisma
cp -r node_modules/@prisma/client .lambda-package/node_modules/@prisma/
cp -r node_modules/.prisma/client .lambda-package/node_modules/.prisma/

echo "Lambda package created in .lambda-package/"
ls -lh .lambda-package/
du -sh .lambda-package/
