#!/bin/bash

# Test script for subcategories functionality
# Run this after starting the server (npm run dev in server directory)

BASE_URL="http://localhost:3001/api"

echo "🧪 Testing Subcategories API"
echo "=============================="
echo ""

# Test 1: Get all categories (hierarchical - default)
echo "📋 Test 1: Get hierarchical categories"
curl -s "${BASE_URL}/categories" | json_pp
echo ""

# Test 2: Get all categories (flat)
echo "📋 Test 2: Get flat categories"
curl -s "${BASE_URL}/categories?flat=true" | json_pp
echo ""

# Test 3: Create a subcategory (Mortgage under Housing)
echo "➕ Test 3: Create subcategory 'Mortgage' under 'housing'"
curl -s -X POST "${BASE_URL}/categories" \
  -H "Content-Type: application/json" \
  -d '{
    "id": "housing-mortgage",
    "name": "Mortgage",
    "allocated_amount": 1500,
    "parent_id": "housing"
  }' | json_pp
echo ""

# Test 4: Create another subcategory (HOA Fees)
echo "➕ Test 4: Create subcategory 'HOA Fees' under 'housing'"
curl -s -X POST "${BASE_URL}/categories" \
  -H "Content-Type: application/json" \
  -d '{
    "id": "housing-hoa",
    "name": "HOA Fees",
    "allocated_amount": 300,
    "parent_id": "housing"
  }' | json_pp
echo ""

# Test 5: Create subcategory for Utilities
echo "➕ Test 5: Create subcategory 'Electricity' under 'utilities'"
curl -s -X POST "${BASE_URL}/categories" \
  -H "Content-Type: application/json" \
  -d '{
    "id": "utilities-electric",
    "name": "Electricity",
    "allocated_amount": 150,
    "parent_id": "utilities"
  }' | json_pp
echo ""

# Test 6: Get hierarchical view again (should show subcategories)
echo "📊 Test 6: Get hierarchical view (with new subcategories)"
curl -s "${BASE_URL}/categories" | json_pp
echo ""

# Test 7: Try to create circular reference (should fail)
echo "❌ Test 7: Try to create circular reference (should fail)"
curl -s -X PUT "${BASE_URL}/categories/housing" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Housing",
    "allocated_amount": 2000,
    "parent_id": "housing"
  }' | json_pp
echo ""

# Test 8: Update subcategory amount
echo "📝 Test 8: Update mortgage amount to $1600"
curl -s -X PUT "${BASE_URL}/categories/housing-mortgage" \
  -H "Content-Type: application/json" \
  -d '{
    "allocated_amount": 1600
  }' | json_pp
echo ""

echo "✅ Tests complete!"
echo ""
echo "To verify in the UI:"
echo "1. Start the frontend: cd website && npm run dev"
echo "2. Navigate to http://localhost:5173/budget"
echo "3. Check if subcategories appear under their parents"



