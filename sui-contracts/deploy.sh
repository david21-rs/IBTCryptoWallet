#!/bin/bash

# Deploy IBT Token to local Sui
# Make sure Sui local network is running: sui start

echo "🔥 Deploying IBT Token to Sui..."

# Publish the module
sui client publish --gas-budget 100000000

echo "✅ Deployment complete!"
echo "💡 Save the Package ID and TreasuryCap object ID from the output above"
echo "💡 You'll need these for your backend configuration"
