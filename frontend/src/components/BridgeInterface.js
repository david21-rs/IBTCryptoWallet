/* eslint-disable no-undef */
/* global BigInt */
import React, { useState, useEffect, useCallback } from 'react';
import { ethers, Contract } from 'ethers';
import { TransactionBlock } from '@mysten/sui.js/transactions'; 
import { useSuiClient, useSuiClientQuery, useSignAndExecuteTransactionBlock } from '@mysten/dapp-kit';

const CONTRACT_ADDRESS = process.env.REACT_APP_ETH_CONTRACT_ADDRESS
const SUI_PACKAGE_ID = process.env.REACT_APP_SUI_PACKAGE_ID

const BRIDGE_ADMIN_ID = '0xbfd54538bfce3aa6c35da37f1fb42d2287a79a9bb7f881cae86fbc9cd5a5de28'; 
const TREASURY_CAP_ID = '0xf6cb8587a84138072abf8b0116ce94ae4bb6122fa85a9dfc8797e41dfc8d3db2';
const IBT_COIN_TYPE = `${SUI_PACKAGE_ID}::ibt_coin::IBT_COIN`;

const IBT_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function burn(uint256 amount, string destinationChain, string destinationAddress)",
  "function faucet()",
];

function BridgeInterface({ ethAccount, suiAccount, ethProvider, onTransactionStart }) {
  const [amount, setAmount] = useState('');
  const [direction, setDirection] = useState('eth-to-sui');
  const [ethBalance, setEthBalance] = useState('0');
  const [suiBalance, setSuiBalance] = useState('0');
  const [loading, setLoading] = useState(false);

  const suiClient = useSuiClient();
  const { mutate: signAndExecute } = useSignAndExecuteTransactionBlock();

  const { data: suiCoinData, refetch: refetchSui } = useSuiClientQuery(
    'getBalance',
    { owner: suiAccount, coinType: IBT_COIN_TYPE },
    { enabled: !!suiAccount }
  );

  const loadBalances = useCallback(async () => {
    if (ethAccount && ethProvider) {
      try {
        const contract = new Contract(CONTRACT_ADDRESS, IBT_ABI, ethProvider);
        const balance = await contract.balanceOf(ethAccount);
        setEthBalance(ethers.formatEther(balance));
      } catch (e) { 
        console.error('ETH Balance Error:', e); 
      }
    }

    if (suiCoinData) {
      const balance = Number(suiCoinData.totalBalance) / 1_000_000_000;
      setSuiBalance(balance.toString());
    }
  }, [ethAccount, ethProvider, suiCoinData]);

  useEffect(() => {
    loadBalances();
    const interval = setInterval(loadBalances, 5000);
    return () => clearInterval(interval);
  }, [loadBalances]);

  const handleBridge = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      alert('Please enter a valid amount');
      return;
    }
    setLoading(true);
    try {
      if (direction === 'eth-to-sui') {
        await bridgeEthToSui();
      } else {
        await bridgeSuiToEth();
      }
    } catch (e) { 
      console.error('Bridge Error:', e);
      alert('Bridge Error: ' + (e?.message || 'Unknown error'));
    }
    setLoading(false);
  };

  const handleEthFaucet = async () => {
    try {
      const signer = await ethProvider.getSigner();
      const contract = new Contract(CONTRACT_ADDRESS, IBT_ABI, signer);
      const tx = await contract.faucet();
      await tx.wait();
      alert('100 IBT tokens received on Ethereum!');
      loadBalances();
    } catch (error) {
      console.error('ETH Faucet error:', error);
      alert('Faucet error: ' + (error?.message || 'Unknown error'));
    }
  };

  const handleSuiFaucet = async () => {
    try {
      console.log('Calling Sui faucet...');
      const txb = new TransactionBlock();
      
      txb.moveCall({
        target: `${SUI_PACKAGE_ID}::ibt_coin::faucet`,
        arguments: [
          txb.object(TREASURY_CAP_ID),
        ],
      });

      signAndExecute(
        { transactionBlock: txb },
        {
          onSuccess: (result) => {
            console.log('Sui faucet success:', result);
            alert('100 IBT tokens received on Sui!');
            refetchSui();
            setTimeout(loadBalances, 1000);
          },
          onError: (err) => {
            console.error('Sui faucet error:', err);
            alert('Sui Faucet Error: ' + (err?.message || 'Transaction failed'));
          }
        }
      );
    } catch (error) {
      console.error('Sui faucet exception:', error);
      alert('Sui faucet error: ' + (error?.message || 'Unknown error'));
    }
  };

  const bridgeEthToSui = async () => {
    const signer = await ethProvider.getSigner();
    const contract = new Contract(CONTRACT_ADDRESS, IBT_ABI, signer);
    const amountWei = ethers.parseEther(amount);
    
    onTransactionStart({ direction: 'eth-to-sui', amount, status: 'burning', from: ethAccount, to: suiAccount });
    
    console.log('Burning on Ethereum...');
    const tx = await contract.burn(amountWei, 'sui', suiAccount);
    await tx.wait();

    console.log('Ethereum burn complete:', tx.hash);
    onTransactionStart({ direction: 'eth-to-sui', amount, status: 'processing', txHash: tx.hash, from: ethAccount, to: suiAccount });
    
    console.log('Now minting on Sui...');
    try {
      const txb = new TransactionBlock();
      const amountInMist = Math.floor(parseFloat(amount) * 1_000_000_000);
      const burnTxHash = Array.from(ethers.getBytes(tx.hash));
      
      txb.moveCall({
        target: `${SUI_PACKAGE_ID}::ibt_coin::mint`,
        arguments: [
          txb.object(TREASURY_CAP_ID),
          txb.object(BRIDGE_ADMIN_ID),
          txb.pure(burnTxHash),
          txb.pure.u64(amountInMist),
          txb.pure.address(suiAccount),
        ],
      });

      console.log('Executing Sui mint...');
      
      signAndExecute(
        { transactionBlock: txb },
        {
          onSuccess: (result) => {
            console.log('Sui mint success:', result);
            onTransactionStart({ 
              direction: 'eth-to-sui', 
              amount, 
              status: 'completed', 
              txHash: result.digest,
              ethTxHash: tx.hash,
              from: ethAccount, 
              to: suiAccount 
            });
            setAmount('');
            refetchSui();
            setTimeout(loadBalances, 1000);
          },
          onError: (err) => {
            console.error('Sui mint error:', err);
            const errorMsg = err?.message || 'Mint failed';
            alert('Burn successful on Ethereum, but Sui mint failed: ' + errorMsg);
            onTransactionStart({ 
              direction: 'eth-to-sui', 
              amount, 
              status: 'failed',
              error: errorMsg,
              note: 'Tokens burned on ETH but not minted on Sui'
            });
          }
        }
      );
    } catch (e) {
      console.error('Sui mint exception:', e);
      alert('Tokens burned on Ethereum, but Sui mint failed: ' + (e?.message || 'Unknown error'));
    }
  };

  const bridgeSuiToEth = async () => {
    if (!amount || parseFloat(amount) <= 0) return;
    onTransactionStart({ direction: 'sui-to-eth', amount, status: 'burning', from: suiAccount, to: ethAccount });

    try {
      const txb = new TransactionBlock();
      const amountInMist = BigInt(Math.floor(parseFloat(amount) * 1_000_000_000));

      const { data: coins } = await suiClient.getCoins({ owner: suiAccount, coinType: IBT_COIN_TYPE });
      if (coins.length === 0) throw new Error("No IBT tokens found. Use the 'GET SUI TOKENS' faucet first!");

      let primaryCoin = txb.object(coins[0].coinObjectId);
      if (coins.length > 1) {
        const otherCoins = coins.slice(1).map(c => txb.object(c.coinObjectId));
        txb.mergeCoins(primaryCoin, otherCoins);
      }

      const [coinToBurn] = txb.splitCoins(primaryCoin, [txb.pure.u64(amountInMist)]);

      const encoder = new TextEncoder();
      const chainBytes = Array.from(encoder.encode('ethereum'));
      const addressBytes = Array.from(encoder.encode(ethAccount));

      txb.moveCall({
        target: `${SUI_PACKAGE_ID}::ibt_coin::burn`,
        arguments: [
          txb.object(BRIDGE_ADMIN_ID),
          coinToBurn,
          txb.pure(chainBytes),
          txb.pure(addressBytes),
        ],
      });

      signAndExecute({ transactionBlock: txb }, {
        onSuccess: (result) => {
          onTransactionStart({ direction: 'sui-to-eth', amount, status: 'completed', txHash: result.digest, from: suiAccount, to: ethAccount });
          setAmount('');
          refetchSui();
        },
        onError: (err) => { throw err; }
      });
    } catch (e) {
      console.error('Sui burn error:', e);
      alert('Sui Burn Failed: ' + e.message);
      onTransactionStart({ direction: 'sui-to-eth', amount, status: 'failed', error: e.message });
    }
  };

  return (
    <div className="card">
      <h2 className="card-title">Bridge Interface</h2>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2rem' }}>
        <div>
          <div style={{ color: '#D4AF37', fontSize: '0.9rem' }}>Ethereum</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{parseFloat(ethBalance).toFixed(2)} IBT</div>
        </div>
        <div>
          <div style={{ color: '#4A90E2', fontSize: '0.9rem' }}>Sui</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{parseFloat(suiBalance).toFixed(2)} IBT</div>
        </div>
      </div>

      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button className="btn" onClick={handleEthFaucet} style={{ padding: '0.8rem 1.5rem' }}>
            GET ETH TOKENS
          </button>
          <button className="btn" onClick={handleSuiFaucet} style={{ padding: '0.8rem 1.5rem' }}>
            GET SUI TOKENS
          </button>
        </div>
        <div style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: '#808080' }}>
          Each faucet gives 100 IBT tokens
        </div>
      </div>

      <div className="input-group">
        <label className="input-label">Bridge Direction</label>
        <select className="input" value={direction} onChange={(e) => setDirection(e.target.value)}>
          <option value="eth-to-sui">Ethereum → Sui</option>
          <option value="sui-to-eth">Sui → Ethereum</option>
        </select>
      </div>

      <div className="input-group">
        <label className="input-label">Amount (IBT)</label>
        <input
          type="number"
          className="input"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
        />
      </div>

      <button className="btn btn-primary" onClick={handleBridge} disabled={loading || !amount} style={{ width: '100%' }}>
        {loading ? 'Processing...' : 'TRAVERSE THE FOG'}
      </button>
    </div>
  );
}

export default BridgeInterface;
