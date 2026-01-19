# TRAVERSE THE FOG - Cross-Chain Bridge

A Soulsborne-themed blockchain bridge connecting Ethereum and Sui. Transfer IBT tokens between chains with epic animations, message appraisals, and bonfire progress tracking.

![Soulsborne Theme](https://img.shields.io/badge/Theme-Soulsborne-gold)
![Ethereum](https://img.shields.io/badge/Ethereum-Local-blue)
![Sui](https://img.shields.io/badge/Sui-Local-cyan)

## Features

### Core Features
- **Cross-Chain Bridge**: Transfer IBT tokens between Ethereum and Sui
- **Smart Contracts**: Solidity (Ethereum) + Move (Sui)
- **Event-Driven Backend**: Automated relayer detecting burns and minting
- **Wallet Integration**: MetaMask + Sui Wallet
- **Test Faucet**: Get test tokens instantly

### Security Features
- **Emergency Pause**: Stop all operations instantly
- **Rate Limiting**: Daily transfer caps to prevent exploits
- **Cryptographic Signatures**: Secure mint approvals
- **Transaction Tracking**: Full history and status

### Soulsborne Theme
- **Fog Wall Animation**: Epic transition effects during bridging
- **Bonfire Progress Tracker**: Visual journey through bridge stages
- **YOU DIED Screen**: Dramatic failure notifications
- **Message Appraisals**: Elden Ring-style player messages
- **Dark Theme**: Gold and blue accents on deep black

## Project Structure

```
bridge-project/
├── ethereum-contracts/       # Solidity smart contracts
│   ├── IBTToken.sol          # ERC-20 token with burn/mint
│   ├── foundry.toml          # Foundry configuration
│   └── deploy.sh             # Deployment script
│
├── sui-contracts/            # Move smart contracts
│   ├── sources/
│   │   └── ibt_coin.move     # Sui Coin implementation
│   ├── Move.toml             # Move configuration
│   └── deploy.sh             # Deployment script
│
├── backend/                  # Node.js relayer server
│   ├── index.js              # Main server with event listeners
│   ├── package.json          # Dependencies
│   └── .env.example          # Configuration template
│
└── frontend/                 # React web application
    ├── src/
    │   ├── App.js            # Main app
    │   ├── App.css           # Soulsborne styling
    │   ├── components/       # React components
    │   └── index.js          # Entry point
    └── package.json          # Dependencies
```

## Quick Start

### Prerequisites

Install these first:
1. **Node.js** (v18+): https://nodejs.org/
2. **Rust**: `curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh`
3. **Foundry**: `curl -L https://foundry.paradigm.xyz | bash && foundryup`
4. **Sui CLI dependencies:** (before running the Sui CLI install command)
sudo apt-get update
sudo apt-get install -y --no-install-recommends \
    tzdata \
    libprotobuf-dev \
    ca-certificates \
    build-essential \
    libssl-dev \
    libclang-dev \
    libpq-dev \
    pkg-config \
    openssl \
    cmake \
    clang
5. **Sui CLI**:
cd ~
git clone https://github.com/MystenLabs/sui.git
cd sui
git checkout mainnet
cargo install --locked --path crates/sui

### Step 1: Start Local Blockchains

**Terminal 1 - Ethereum (Anvil)**
```bash
anvil
```
Keep this running. Note the displayed account addresses and private keys.

**Terminal 2 - Sui**
```bash
sui genesis --force
sui start
```
Keep this running too.

### Step 2: Deploy Smart Contracts

**Deploy to Ethereum**
```bash
cd ethereum-contracts
git init
git add .

# Install OpenZeppelin (needed for ERC20)
forge install OpenZeppelin/openzeppelin-contracts

# Deploy
chmod +x deploy.sh
./deploy.sh
```
**Save the deployed contract address!**

**Deploy to Sui**
```bash
cd ../sui-contracts

# Deploy
sui client test-publish --gas-budget 100000000 --build-env localnet
```
**Save all ID's'!**

### Step 3: Configure Backend

```bash
cd ../backend

# Install dependencies
npm install --legacy-peer-deps

# Create .env file
cp .env.example .env

# Edit .env and add your deployed addresses
nano .env
```

Update these values in `.env`:
- `ETH_CONTRACT_ADDRESS`: From Step 2 Ethereum deployment
- `SUI_PACKAGE_ID`: From Step 2 Sui deployment

**Start backend**
```bash
npm start
```
Keep this running in Terminal 3.

### Step 4: Configure & Start Frontend

```bash
cd ../frontend

# Install dependencies
npm install --legacy-peer-deps
npm install --save-dev ajv@^7 --legacy-peer-deps

# Create .env file
cp .env.example .env

# Edit .env and add your addresses
nano .env
```

Update `.env` with your contract addresses.

**Start frontend**
```bash
npm start
```

The app will open at http://localhost:3000

### Step 5: Connect Wallets

**MetaMask Setup**
1. Open MetaMask
2. Add Network Manually:
   - Network Name: `Anvil Local`
   - RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `31337`
   - Currency: `ETH`
3. Import Account:
   - Use one of the private keys Anvil displayed
   - Default key: `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80`

**Sui Wallet Setup**
1. Install Nightly browser extension
2. Import wallet using Sui CLI:
   ```bash
   sui client active-address
   # Copy the displayed address
   
   sui keytool export --key-identity <address>
   # Copy the suiprivkey... string
   ```

### Step 6: Test the Bridge!

1. Connect both wallets in the UI
2. Click "Get Test Tokens" to mint 100 IBT on Ethereum
3. Enter amount (e.g., `10`)
4. Select direction: Ethereum → Sui
5. Click **"TRAVERSE THE FOG"**
6. Watch the bonfire animation!

## Usage Guide

### Bridging Tokens

**Ethereum → Sui:**
1. You burn tokens on Ethereum
2. Backend detects the burn
3. Backend generates mint signature
4. Tokens appear on Sui

**Sui → Ethereum:**
1. You burn tokens on Sui
2. Backend detects burn
3. Backend auto-mints on Ethereum
4. Tokens appear in your MetaMask

### Message Appraisals

1. Click "Leave Message"
2. Select 3-5 words from the word bank
3. Submit your message
4. See it appear in the feed (stored locally)

### Admin Functions

**Pause Bridge (Emergency)**
```bash
# On Ethereum
cast send $CONTRACT_ADDRESS "pause()" --private-key $PRIVATE_KEY --rpc-url http://127.0.0.1:8545

# On Sui
sui client call --package $PACKAGE_ID --module ibt_coin --function pause --args $ADMIN_OBJECT --gas-budget 10000000
```

## Configuration

### Rate Limits
Default: 10,000 IBT per day

**Change on Ethereum:**
```solidity
contract.setDailyLimit(ethers.parseEther("20000")); // 20,000 IBT
```

**Change on Sui:**
```bash
sui client call --package $PACKAGE_ID --module ibt_coin --function set_daily_limit --args $ADMIN_OBJECT 20000000000000 --gas-budget 10000000
```

### Environment Variables

**Backend (.env)**
```
ETHEREUM_RPC=http://127.0.0.1:8545
ETH_CONTRACT_ADDRESS=0x...
ETH_PRIVATE_KEY=0x...
SUI_RPC=http://127.0.0.1:9000
SUI_PACKAGE_ID=0x...
PORT=3001
```

**Frontend (.env)**
```
REACT_APP_ETH_CONTRACT_ADDRESS=0x...
REACT_APP_SUI_PACKAGE_ID=0x...
REACT_APP_BACKEND_URL=http://localhost:3001
```

## Troubleshooting

**"Cannot connect to Ethereum"**
- Ensure Anvil is running
- Check MetaMask is on the Anvil network (Chain ID 31337)

**"Cannot connect to Sui"**
- Ensure `sui start` is running
- Verify Sui Wallet is configured for localnet

**"Transaction failed"**
- Check you have enough tokens
- Verify daily limit hasn't been exceeded
- Look at backend logs for errors

**"Fog wall animation stuck"**
- Refresh the page
- Check backend is running and processing events
- Look at browser console for errors

## Technical Details

### Smart Contract Functions

**Ethereum (IBTToken.sol)**
- `mint(address to, uint256 amount, bytes32 burnTxHash)`: Mint tokens
- `burn(uint256 amount, string chain, string address)`: Burn tokens
- `pause()` / `unpause()`: Emergency controls
- `faucet()`: Get test tokens

**Sui (ibt_coin.move)**
- `mint()`: Mint tokens (requires TreasuryCap)
- `burn()`: Burn tokens
- `pause()` / `unpause()`: Emergency controls
- `faucet()`: Get test tokens

### Architecture

```
User (Frontend)
    ↓
MetaMask / Sui Wallet
    ↓
Smart Contracts (Ethereum / Sui)
    ↓ (Events)
Backend Relayer (Event Listener)
    ↓ (API)
Frontend (Status Updates)
```

## Customization

### Change Theme Colors

Edit `frontend/src/App.css`:
```css
/* Gold accent */
--primary-gold: #D4AF37;

/* Blue accent */
--primary-blue: #4A90E2;

/* Background */
--bg-dark: #0a0a0a;
```

### Add More Message Words

Edit `frontend/src/components/MessageAppraisal.js`:
```javascript
const WORD_BANK = [
  'Try', 'ahead', 'but', 'beware',
  // Add your words here
  'amazing', 'legendary', 'epic'
];
```

## Production Deployment

**This is a development project. For production:**

1. Use mainnet RPC endpoints
2. Implement proper cryptographic signatures
3. Add authentication for admin functions
4. Use a database instead of in-memory storage
5. Implement comprehensive error handling
6. Add monitoring and alerts
7. Audit smart contracts
8. Use a decentralized oracle network

## License

MIT License - feel free to use and modify!

## Credits

- **Dark Souls / Elden Ring** - Theme inspiration
- **Ethereum** - Smart contract platform
- **Sui** - High-performance blockchain
- **Foundry** - Ethereum development toolkit
- **React** - Frontend framework
- **Framer Motion** - Animations

---

**May the golden order guide your code!** \\[T]/

---

## Support

Having issues? Check:
1. All terminals are running (Anvil, Sui, Backend, Frontend)
2. Wallets are connected to correct networks
3. Environment variables are set correctly
4. Contract addresses are correct

Still stuck? Review the logs in each terminal window.
