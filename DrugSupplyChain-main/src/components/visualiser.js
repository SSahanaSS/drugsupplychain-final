import React, { useState, useEffect } from 'react';
import { BrowserProvider, formatEther } from 'ethers';

const BlockchainVisualizer = () => {
  const [blocks, setBlocks] = useState([]);
  const [currentAccount, setCurrentAccount] = useState(null);
  const [balance, setBalance] = useState('0');
  const [mempool, setMempool] = useState([]);
  const [consensusInfo, setConsensusInfo] = useState(null);
  const [provider, setProvider] = useState(null);

  // ----------------------------------------------------------
  // 🧩 Connect to MetaMask / Hardhat
  // ----------------------------------------------------------
  useEffect(() => {
    const connectToNetwork = async () => {
      if (!window.ethereum) {
        alert('Please install MetaMask!');
        return;
      }
      try {
        const ethersProvider = new BrowserProvider(window.ethereum);
        setProvider(ethersProvider);

        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        setCurrentAccount(accounts[0]);

        const bal = await ethersProvider.getBalance(accounts[0]);
        setBalance(parseFloat(formatEther(bal)).toFixed(4));

        await loadBlocks(ethersProvider);
        updateMempool(); // Load mempool immediately
      } catch (err) {
        console.error('Error connecting to network:', err);
      }
    };
    connectToNetwork();
  }, []);

  // ----------------------------------------------------------
  // 📥 Load Mempool (Pending Transactions)
  // ----------------------------------------------------------
  const updateMempool = () => {
    try {
      const pendingTxs = JSON.parse(localStorage.getItem('pendingTransactions') || '[]');
      setMempool(pendingTxs);
    } catch (err) {
      console.error('Error reading mempool:', err);
    }
  };

  useEffect(() => {
    updateMempool();
    const interval = setInterval(updateMempool, 5000); // Refresh every 5s
    return () => clearInterval(interval);
  }, []);

  // ----------------------------------------------------------
  // 📦 Load Recent Blocks with Full Details
  // ----------------------------------------------------------
  const loadBlocks = async (ethersProvider) => {
    try {
      const blockNumber = await ethersProvider.getBlockNumber();
      const recentBlocks = [];

      for (let i = Math.max(0, blockNumber - 5); i <= blockNumber; i++) {
        const block = await ethersProvider.getBlock(i, true); // true → include transactions
        if (block) {
          recentBlocks.push({
            number: block.number,
            hash: block.hash,
            parentHash: block.parentHash,
            miner: block.miner,
            gasLimit: block.gasLimit?.toString(),
            gasUsed: block.gasUsed?.toString(),
            baseFeePerGas: block.baseFeePerGas?.toString(),
            timestamp: new Date(Number(block.timestamp) * 1000).toLocaleString(),
            txCount: block.transactions?.length || 0,
            transactions: block.transactions || [],
          });
        }
      }

      setBlocks(recentBlocks.reverse());

      // Simulated PoS validator info
      if (recentBlocks.length > 0) {
        const latest = recentBlocks[recentBlocks.length - 1];
        const validators = [
          'Node-1 (Manufacturer)',
          'Node-2 (Distributor)',
          'Node-3 (Pharmacy)',
          'Node-4 (Customer)',
        ];
        const selectedValidator = validators[latest.number % validators.length];
        setConsensusInfo({
          consensus: 'Proof of Stake (PoS)',
          validator: selectedValidator,
          blockNumber: latest.number,
          hash: latest.hash,
          timestamp: latest.timestamp,
        });
      }
    } catch (err) {
      console.error('Error loading blocks:', err);
    }
  };

  // ----------------------------------------------------------
  // ⛏️ Manual Mine Button
  // ----------------------------------------------------------
  const mineBlock = async () => {
    try {
      await fetch('http://127.0.0.1:8545', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          method: 'evm_mine',
          params: [],
          id: 1,
        }),
      });

      localStorage.removeItem('pendingTransactions');
      setMempool([]);

      if (provider) await loadBlocks(provider);
      alert('✅ Block mined successfully!');
    } catch (err) {
      console.error('Error mining block:', err);
      alert('Error mining block manually.');
    }
  };

  // ----------------------------------------------------------
  // 🔁 Refresh blocks every 5 seconds
  // ----------------------------------------------------------
  useEffect(() => {
    if (!provider) return;
    const interval = setInterval(() => loadBlocks(provider), 5000);
    return () => clearInterval(interval);
  }, [provider]);

  // ----------------------------------------------------------
  // 🧩 Helpers
  // ----------------------------------------------------------
  const formatAddress = (addr) => (addr ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : 'N/A');

  // ----------------------------------------------------------
  // 🖥️ UI
  // ----------------------------------------------------------
  return (
    <div style={{ padding: '20px', backgroundColor: '#0f172a', minHeight: '100vh', color: '#fff', fontFamily: 'Arial' }}>
      <h1 style={{ color: '#00d4ff', fontSize: '32px', marginBottom: '10px' }}>⚙️ Blockchain Visualizer</h1>
      <p style={{ color: '#94a3b8', marginBottom: '30px' }}>Live View - Tracks Blockchain State in Real Time</p>

      {/* Account Info */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '15px', margin: '30px 0' }}>
        <div style={{ background: '#1e293b', padding: '20px', borderRadius: '8px' }}>
          <h4 style={{ color: '#94a3b8' }}>Account</h4>
          <p>{currentAccount ? formatAddress(currentAccount) : 'Not Connected'}</p>
        </div>
        <div style={{ background: '#1e293b', padding: '20px', borderRadius: '8px' }}>
          <h4 style={{ color: '#94a3b8' }}>Balance</h4>
          <p style={{ fontSize: '20px', fontWeight: 'bold' }}>{balance} ETH</p>
        </div>
      </div>

      {/* Mempool */}
      <div style={{ background: '#1e293b', padding: '20px', borderRadius: '10px', border: '2px solid #fbbf24', marginBottom: '25px' }}>
        <h2 style={{ color: '#fbbf24' }}>📥 Mempool (Pending Transactions)</h2>
        {mempool.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#64748b' }}>No pending transactions</p>
        ) : (
          mempool.map((tx, i) => (
            <div key={i} style={{ background: '#0f172a', padding: '15px', borderRadius: '8px', marginBottom: '10px', borderLeft: '4px solid #fbbf24' }}>
              <strong>{tx.function} ({tx.role})</strong>
              <p>From: {formatAddress(tx.from)}</p>
              <p>To: {formatAddress(tx.to)}</p>
              <p style={{ color: '#64748b' }}>Created: {tx.timestamp}</p>
            </div>
          ))
        )}
      </div>

      <button
        onClick={mineBlock}
        style={{ background: '#22c55e', color: '#fff', padding: '10px 20px', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', marginBottom: '30px' }}
      >
        ⛏️ Mine Block
      </button>

      {/* Consensus Info */}
      {consensusInfo && (
        <div style={{ background: '#1e293b', padding: '20px', borderRadius: '10px', border: '2px solid #8b5cf6', marginBottom: '25px' }}>
          <h3 style={{ color: '#8b5cf6' }}>🏆 Latest Consensus Info</h3>
          <p><strong>Consensus:</strong> {consensusInfo.consensus}</p>
          <p><strong>Validator:</strong> {consensusInfo.validator}</p>
          <p><strong>Block:</strong> #{consensusInfo.blockNumber}</p>
          <p><strong>Hash:</strong> {consensusInfo.hash}</p>
          <p><strong>Time:</strong> {consensusInfo.timestamp}</p>
        </div>
      )}

      {/* Recent Blocks */}
      <div style={{ background: '#1e293b', padding: '20px', borderRadius: '10px' }}>
        <h2 style={{ color: '#00d4ff' }}>📦 Recent Blocks</h2>
        {blocks.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#64748b' }}>No blocks yet.</p>
        ) : (
          blocks.map((block, i) => (
            <div key={i} style={{ background: '#0f172a', padding: '15px', borderRadius: '8px', marginBottom: '15px', border: '1px solid #334155' }}>
              <h4 style={{ color: '#00d4ff' }}>Block #{block.number}</h4>
              <p><strong>Hash:</strong> {block.hash}</p>
              <p><strong>Parent Hash:</strong> {block.parentHash}</p>
              <p><strong>Miner:</strong> {formatAddress(block.miner)}</p>
              <p><strong>Gas Used:</strong> {block.gasUsed}</p>
              <p><strong>Gas Limit:</strong> {block.gasLimit}</p>
              <p><strong>Base Fee:</strong> {block.baseFeePerGas}</p>
              <p><strong>Timestamp:</strong> {block.timestamp}</p>
              <p><strong>Transaction Count:</strong> {block.txCount}</p>
              {block.transactions.length > 0 && (
                <details style={{ marginTop: '10px' }}>
                  <summary style={{ cursor: 'pointer', color: '#fbbf24' }}>View Transactions ({block.txCount})</summary>
                  <div style={{ marginTop: '10px' }}>
                    {block.transactions.map((tx, idx) => (
                      <div key={idx} style={{ background: '#1e293b', padding: '8px', borderRadius: '6px', marginBottom: '6px' }}>
                        <p><strong>From:</strong> {formatAddress(tx.from)}</p>
                        <p><strong>To:</strong> {formatAddress(tx.to)}</p>
                        <p><strong>Hash:</strong> {tx.hash}</p>
                        <p><strong>Gas:</strong> {tx.gasLimit?.toString()}</p>
                        <p><strong>Value:</strong> {formatEther(tx.value || 0)} ETH</p>
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default BlockchainVisualizer;