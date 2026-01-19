import '@mysten/dapp-kit/dist/index.css';
import React, { useState, useEffect } from 'react';
import { SuiClientProvider, WalletProvider } from '@mysten/dapp-kit';
import { getFullnodeUrl } from '@mysten/sui.js/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserProvider } from 'ethers';
import './App.css';
import BridgeInterface from './components/BridgeInterface';
import TransactionTracker from './components/TransactionTracker';
import WalletConnect from './components/WalletConnect';
import MessageAppraisal from './components/MessageAppraisal';

const queryClient = new QueryClient();

const networks = {
  localnet: { url: 'http://127.0.0.1:9000' },
};

function App() {
  const [ethAccount, setEthAccount] = useState(null);
  const [suiAccount, setSuiAccount] = useState(null);
  const [ethProvider, setEthProvider] = useState(null);
  const [currentTx, setCurrentTx] = useState(null);
  const [showFogWall, setShowFogWall] = useState(false);

  // Connect MetaMask
  const connectEthereum = async () => {
    if (window.ethereum) {
      try {
        const provider = new BrowserProvider(window.ethereum);
        const accounts = await provider.send('eth_requestAccounts', []);
        setEthProvider(provider);
        setEthAccount(accounts[0]);

        // Switch to local network if needed
        try {
          await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: '0x7A69' }], // 31337 in hex (Anvil default)
          });
        } catch (switchError) {
          // If network doesn't exist, add it
          if (switchError.code === 4902) {
            await window.ethereum.request({
              method: 'wallet_addEthereumChain',
              params: [{
                chainId: '0x7A69',
                chainName: 'Anvil Local',
                rpcUrls: ['http://127.0.0.1:8545'],
                nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 }
              }]
            });
          }
        }
      } catch (error) {
        console.error('Failed to connect MetaMask:', error);
      }
    } else {
      alert('MetaMask not detected! Please install MetaMask.');
    }
  };

  return (
    <QueryClientProvider client={queryClient}>
      <SuiClientProvider networks={networks} defaultNetwork="localnet">
        <WalletProvider>
          <div className="App">
            {/* Background */}
            <div className="background-fog"></div>
            
            {/* Header */}
            <header className="app-header">
              <h1 className="title">⚔️ TRAVERSE THE FOG ⚔️</h1>
              <p className="subtitle">Cross-Chain Bridge: Ethereum ⟷ Sui</p>
            </header>

            {/* Wallet Connection */}
            <WalletConnect
              ethAccount={ethAccount}
              suiAccount={suiAccount}
              onConnectEth={connectEthereum}
              onSuiAccountChange={setSuiAccount}
            />

            {/* Main Bridge Interface */}
            {ethAccount && suiAccount && (
              <>
                <BridgeInterface
                  ethAccount={ethAccount}
                  suiAccount={suiAccount}
                  ethProvider={ethProvider}
                  onTransactionStart={(tx) => {
                    setCurrentTx(tx);
                    setShowFogWall(true);
                  }}
                />

                {/* Transaction Tracker */}
                {currentTx && (
                  <TransactionTracker
                    transaction={currentTx}
                    showFogWall={showFogWall}
                    onComplete={() => {
                      setShowFogWall(false);
                      setTimeout(() => setCurrentTx(null), 3000);
                    }}
                  />
                )}

                {/* Message Appraisals */}
                <MessageAppraisal />
              </>
            )}

            {/* Footer */}
            <footer className="app-footer">
              <p>May the golden order guide your transactions</p>
              <p className="hint">\\[T]/ Praise the Bridge! \\[T]/</p>
            </footer>
          </div>
        </WalletProvider>
      </SuiClientProvider>
    </QueryClientProvider>
  );
}

export default App;
