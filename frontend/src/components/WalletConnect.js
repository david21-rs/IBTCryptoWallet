import React from 'react';
import { ConnectButton, useCurrentAccount } from '@mysten/dapp-kit';

function WalletConnect({ ethAccount, onConnectEth, onSuiAccountChange }) {
  const currentSuiAccount = useCurrentAccount();

  React.useEffect(() => {
    if (currentSuiAccount) {
      onSuiAccountChange(currentSuiAccount.address);
    }
  }, [currentSuiAccount, onSuiAccountChange]);

  return (
    <div className="wallet-status">
      <div className={`wallet-card ${ethAccount ? 'wallet-connected' : ''}`}>
        <div className="wallet-name">Ethereum (MetaMask)</div>
        {ethAccount ? (
          <div className="wallet-address">
            {ethAccount.slice(0, 6)}...{ethAccount.slice(-4)}
          </div>
        ) : (
          <button className="btn" onClick={onConnectEth}>
            Connect MetaMask
          </button>
        )}
      </div>

      <div className={`wallet-card ${currentSuiAccount ? 'wallet-connected' : ''}`}>
        <div className="wallet-name">Sui Wallet</div>
        {currentSuiAccount ? (
          <div className="wallet-address">
            {currentSuiAccount.address.slice(0, 6)}...{currentSuiAccount.address.slice(-4)}
          </div>
        ) : (
          <ConnectButton className="btn" />
        )}
      </div>
    </div>
  );
}

export default WalletConnect;
