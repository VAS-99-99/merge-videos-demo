#!/bin/bash

# Test script for Video Merge Server

echo "🧪 Video Merge Server Test Script"
echo "=================================="
echo ""

# Check if server is running
echo "1. Testing health endpoint..."
curl -s http://localhost:3000/health | jq . || echo "❌ Server not running or jq not installed"
echo ""

# Test root endpoint
echo "2. Testing service info endpoint..."
curl -s http://localhost:3000/ | jq . || echo "❌ Server not running"
echo ""

# Test merge endpoint with sample (this will fail without valid URLs)
echo "3. Testing merge endpoint validation..."
curl -s -X POST http://localhost:3000/merge-videos \
  -H "Content-Type: application/json" \
  -d '{"videos": []}' | jq . || echo "❌ Server not running"
echo ""

echo "✅ Basic tests complete!"
echo ""
echo "To test with actual video merging, use:"
echo "curl -X POST http://localhost:3000/merge-videos \\"
echo "  -H 'Content-Type: application/json' \\"
echo "  -d '{\"videos\":[\"URL1\",\"URL2\"]}' \\"
echo "  --output merged.mp4"
