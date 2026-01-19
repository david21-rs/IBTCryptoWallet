import express from 'express';
import cors from 'cors';
import { ethers } from 'ethers';
import { SuiClient, getFullnodeUrl } from '@mysten/sui.js/client';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Configuration
const ETHEREUM_RPC = process.env.ETHEREUM_RPC || 'http://127.0.0.1:8545';
const SUI_RPC = process.env.SUI_RPC || 'http://127.0.0.1:9000';
const ETH_CONTRACT_ADDRESS = process.env.ETH_CONTRACT_ADDRESS;
const SUI_PACKAGE_ID = process.env.SUI_PACKAGE_ID;
const ETH_PRIVATE_KEY = process.env.ETH_PRIVATE_KEY;

// Ethereum setup
const ethProvider = new ethers.JsonRpcProvider(ETHEREUM_RPC);
const ethWallet = new ethers.Wallet(ETH_PRIVATE_KEY, ethProvider);

// Sui setup
const suiClient = new SuiClient({ url: SUI_RPC });

// IBT Token ABI
const IBT_ABI = [
    "event TokensBurned(address indexed from, uint256 amount, string destinationChain, string destinationAddress)",
    "event TokensMinted(address indexed to, uint256 amount, bytes32 indexed burnTxHash)",
    "function mint(address to, uint256 amount, bytes32 burnTxHash) external",
];

let ethContract;
if (ETH_CONTRACT_ADDRESS) {
    ethContract = new ethers.Contract(ETH_CONTRACT_ADDRESS, IBT_ABI, ethWallet);
}

// Store pending transactions
const pendingTransactions = new Map();
const completedTransactions = new Map();

// Listen to Ethereum burn events
async function listenEthereumBurns() {
    console.log('Listening for Ethereum burn events...');
    
    if (!ethContract) {
        console.log('ETH_CONTRACT_ADDRESS not set. Skipping Ethereum listener.');
        return;
    }

    ethContract.on('TokensBurned', async (from, amount, destinationChain, destinationAddress, event) => {
        console.log('\nEthereum Burn Detected!');
        console.log('From:', from);
        console.log('Amount:', ethers.formatEther(amount), 'IBT');
        console.log('Destination:', destinationChain);
        console.log('Address:', destinationAddress);
        console.log('Tx Hash:', event.log.transactionHash);

        if (destinationChain.toLowerCase() === 'sui') {
            const txId = event.log.transactionHash;
            const burnData = {
                from,
                amount: amount.toString(),
                destinationAddress,
                sourceChain: 'ethereum',
                targetChain: 'sui',
                status: 'pending_mint',
                timestamp: Date.now(),
                ethTxHash: txId,
            };

            pendingTransactions.set(txId, burnData);

            // Generate signature for minting on Sui
            const signature = await generateMintSignature({
                recipient: destinationAddress,
                amount: amount.toString(),
                burnTxHash: txId,
            });

            burnData.signature = signature;
            burnData.status = 'ready_to_mint';

            console.log('Mint signature generated for Sui');
            console.log('Transaction ready for user to claim on Sui');
        }
    });
}

// Listen to Sui burn events
async function listenSuiBurns() {
    console.log('Listening for Sui burn events...');
    
    if (!SUI_PACKAGE_ID) {
        console.log('SUI_PACKAGE_ID not set. Skipping Sui listener.');
        return;
    }

    // Subscribe to events
    const subscriptionId = await suiClient.subscribeEvent({
        filter: {
            Package: SUI_PACKAGE_ID,
        },
        onMessage: async (event) => {
            if (event.type.includes('TokensBurned')) {
                console.log('\nSui Burn Detected!');
                console.log('Event:', event.parsedJson);

                const { from, amount, destination_chain, destination_address } = event.parsedJson;

                if (destination_chain === 'ethereum') {
                    const txId = event.id.txDigest;
                    const burnData = {
                        from,
                        amount,
                        destinationAddress: destination_address,
                        sourceChain: 'sui',
                        targetChain: 'ethereum',
                        status: 'pending_mint',
                        timestamp: Date.now(),
                        suiTxHash: txId,
                    };

                    pendingTransactions.set(txId, burnData);

                    // Auto-mint on Ethereum (since we have the private key)
                    try {
                        const tx = await ethContract.mint(
                            destination_address,
                            amount,
                            ethers.id(txId)
                        );
                        await tx.wait();

                        burnData.status = 'completed';
                        burnData.ethMintTxHash = tx.hash;
                        completedTransactions.set(txId, burnData);
                        pendingTransactions.delete(txId);

                        console.log('Tokens minted on Ethereum:', tx.hash);
                    } catch (error) {
                        console.error('Error minting on Ethereum:', error.message);
                        burnData.status = 'failed';
                        burnData.error = error.message;
                    }
                }
            }
        },
    });

    console.log('Sui event subscription active:', subscriptionId);
}

// Generate a signature for minting (simplified version)
async function generateMintSignature(data) {
    // In a production system, this would be a proper cryptographic signature
    // For this demo, we'll create a simple hash-based signature
    const message = `${data.recipient}-${data.amount}-${data.burnTxHash}`;
    const signature = ethers.id(message);
    return signature;
}

// API Routes

// Health check
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        ethereum: !!ETH_CONTRACT_ADDRESS,
        sui: !!SUI_PACKAGE_ID,
        timestamp: Date.now(),
    });
});

// Get pending transaction
app.get('/api/transaction/:txHash', (req, res) => {
    const { txHash } = req.params;
    const pending = pendingTransactions.get(txHash);
    const completed = completedTransactions.get(txHash);

    if (completed) {
        return res.json({ status: 'found', transaction: completed });
    }

    if (pending) {
        return res.json({ status: 'found', transaction: pending });
    }

    res.json({ status: 'not_found' });
});

// Get all pending transactions
app.get('/api/pending', (req, res) => {
    const pending = Array.from(pendingTransactions.values());
    res.json({ transactions: pending });
});

// Get transaction history
app.get('/api/history', (req, res) => {
    const { address } = req.query;
    let transactions = Array.from(completedTransactions.values());

    if (address) {
        transactions = transactions.filter(
            tx => tx.from.toLowerCase() === address.toLowerCase() ||
                  tx.destinationAddress.toLowerCase() === address.toLowerCase()
        );
    }

    res.json({ transactions });
});

// Get bridge stats
app.get('/api/stats', (req, res) => {
    const pending = pendingTransactions.size;
    const completed = completedTransactions.size;
    const total = pending + completed;

    res.json({
        pending,
        completed,
        total,
        timestamp: Date.now(),
    });
});

// Start server
const PORT = process.env.PORT || 3001;

app.listen(PORT, async () => {
    console.log('\nTRAVERSE THE FOG - Bridge Backend');
    console.log(`Server running on port ${PORT}`);
    console.log('\nConfiguration:');
    console.log('  Ethereum RPC:', ETHEREUM_RPC);
    console.log('  Sui RPC:', SUI_RPC);
    console.log('  ETH Contract:', ETH_CONTRACT_ADDRESS || 'Not configured');
    console.log('  SUI Package:', SUI_PACKAGE_ID || 'Not configured');
    console.log('\n');

    // Start event listeners
    await listenEthereumBurns();
    await listenSuiBurns();

    console.log('\nBackend is ready to relay bridge transactions!\n');
});

// Handle graceful shutdown
process.on('SIGINT', () => {
    console.log('\nShutting down backend...');
    process.exit(0);
});
