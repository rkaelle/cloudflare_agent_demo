#!/bin/bash

# NetLens Quick Test Script
# Usage: ./test-netlens.sh [domain]

set -e

DOMAIN=${1:-"example.com"}
BASE_URL=${2:-"http://localhost:8787"}

echo "🔍 NetLens Quick Test"
echo "===================="
echo ""
echo "Testing domain: $DOMAIN"
echo "API endpoint: $BASE_URL"
echo ""

# Test 1: Check if server is running
echo "1️⃣  Checking server health..."
if curl -s -f "$BASE_URL/netlens" > /dev/null; then
    echo "✅ Server is running"
else
    echo "❌ Server is not responding. Run 'npm run dev' first."
    exit 1
fi
echo ""

# Test 2: Start a diagnostic
echo "2️⃣  Starting diagnostic for $DOMAIN..."
RESPONSE=$(curl -s -X POST "$BASE_URL/api/diagnose" \
    -H "Content-Type: application/json" \
    -d "{\"target\":\"$DOMAIN\"}")

RUN_ID=$(echo $RESPONSE | grep -o '"runId":"[^"]*"' | cut -d'"' -f4)

if [ -z "$RUN_ID" ]; then
    echo "❌ Failed to start diagnostic"
    echo "Response: $RESPONSE"
    exit 1
fi

echo "✅ Diagnostic started"
echo "   Run ID: $RUN_ID"
echo ""

# Test 3: Wait and check results
echo "3️⃣  Waiting for results (10 seconds)..."
sleep 10
echo ""

echo "4️⃣  Fetching diagnostic history..."
RUNS=$(curl -s "$BASE_URL/api/runs")

if echo "$RUNS" | grep -q "$RUN_ID"; then
    echo "✅ Diagnostic found in history"
    echo ""
    echo "📊 Results preview:"
    echo "$RUNS" | head -n 20
    echo "..."
    echo ""
    echo "🌐 View full results at: $BASE_URL/netlens"
else
    echo "⚠️  Diagnostic not found yet. It may still be processing."
    echo "   Check: $BASE_URL/netlens"
fi

echo ""
echo "✨ Test complete!"
echo ""
echo "Next steps:"
echo "  • Open $BASE_URL/netlens in your browser"
echo "  • Try more domains: ./test-netlens.sh cloudflare.com"
echo "  • Deploy to production: npx wrangler deploy"
