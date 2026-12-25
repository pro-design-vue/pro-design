#!/bin/sh

set -e

pnpm i --frozen-lockfile

pnpm docs:build

echo "✅ Build completed"
