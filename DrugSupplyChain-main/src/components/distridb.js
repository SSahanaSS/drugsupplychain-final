import React, { useState, useEffect } from "react";
import { BrowserProvider, Contract } from "ethers";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "../contract/drugsupplychainrbac";

export default function DistributorDashboard({ account }) {
  const [contract, setContract] = useState(null);
  const [batchNumber, setBatchNumber] = useState("");
  const [pharmacy, setPharmacy] = useState("");
  const [error, setError] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [mempool, setMempool] = useState([]);
  const [recentBlocks, setRecentBlocks] = useState([]);

  // Initialize contract
  useEffect(() => {
    const init = async () => {
      try {
        if (!window.ethereum) throw new Error("Metamask not installed");
        const provider = new BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        const contractInstance = new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
        setContract(contractInstance);
      } catch (err) {
        console.error("Initialization Error:", err);
        setError(err.message);
      }
    };
    init();
  }, []);

  // Add to mempool before mining
  const transferToPharmacy = async () => {
    if (!batchNumber || !pharmacy) return alert("Fill both fields!");
    const tempTx = {
      batchNumber,
      pharmacy,
      status: "Pending",
      id: Date.now(),
    };

    // Add to mempool (simulated)
    setMempool((prev) => [...prev, tempTx]);

    try {
      const tx = await contract.transferToPharmacy(batchNumber, pharmacy);
      await tx.wait();
      alert("Drug transferred successfully!");

      // Update mempool to show success
      setMempool((prev) =>
        prev.map((t) => (t.id === tempTx.id ? { ...t, status: "Confirmed" } : t))
      );
    } catch (err) {
      console.error("Transfer Error:", err);
      setError(err.message);
      alert("Transfer failed!");
    }
  };

  // Mining Simulation
  const mineBlock = () => {
    if (mempool.length === 0) return alert("No pending transactions!");

    const newBlock = {
      id: recentBlocks.length + 1,
      timestamp: new Date().toLocaleString(),
      transactions: mempool,
    };

    setRecentBlocks((prev) => [newBlock, ...prev]);
    setMempool([]); // clear mempool after mining
    alert("Block mined successfully!");
  };

  // Fetch blockchain transactions
  const getTransactions = async () => {
    if (!contract) return;
    try {
      const filter = contract.filters.DrugTransferred(null, null, account, null);
      const logs = await contract.queryFilter(filter, 0, "latest");

      const parsed = await Promise.all(
        logs.map(async (log) => {
          const batchNum = log.args[0];
          let details = {};
          try {
            const d = await contract.getDrug(batchNum);
            details = {
              drugName: d.drugName,
              manufacturer: d.manufacturer,
              composition: d.composition,
              productionDate: d.productionDate,
              expiryDate: d.expiryDate,
              price: d.price?.toString?.() || d.price,
              qrCode: d.qrCode,
              currentOwner: d.currentOwner,
            };
          } catch {
            details = {};
          }

          return {
            batchNumber: batchNum,
            from: log.args[1],
            to: log.args[2],
            role: log.args[3],
            txHash: log.transactionHash,
            ...details,
          };
        })
      );

      setTransactions(parsed);
    } catch (err) {
      console.error("Error fetching transactions:", err);
      setError(err.message);
    }
  };

  return (
    <div style={containerStyle}>
      <div style={dashboardStyle}>
        <h2 style={{ color: "#1e88e5" }}>Distributor Dashboard</h2>
        <p>
          <strong>Connected Account:</strong> {account}
        </p>

        {error && <div style={{ color: "red" }}>{error}</div>}

        <h3>Transfer to Pharmacy</h3>
        <input
          style={inputStyle}
          placeholder="Batch Number"
          value={batchNumber}
          onChange={(e) => setBatchNumber(e.target.value)}
        />
        <input
          style={inputStyle}
          placeholder="Pharmacy Address"
          value={pharmacy}
          onChange={(e) => setPharmacy(e.target.value)}
        />
        <button style={buttonStyle} onClick={transferToPharmacy}>
          Add Transaction to Mempool
        </button>

        {/* Mempool Section */}
        <h3 style={{ marginTop: "25px" }}>🧱 Mempool (Pending Transactions)</h3>
        {mempool.length === 0 ? (
          <p style={{ color: "#777" }}>No pending transactions</p>
        ) : (
          <ul>
            {mempool.map((tx) => (
              <li key={tx.id}>
                Batch: {tx.batchNumber} → {tx.pharmacy} ({tx.status})
              </li>
            ))}
          </ul>
        )}
        <button style={buttonStyleAlt} onClick={mineBlock}>
          ⛏️ Mine Block
        </button>

        {/* Recent Blocks Section */}
        <h3 style={{ marginTop: "30px" }}>📦 Recent Blocks</h3>
        {recentBlocks.length === 0 ? (
          <p style={{ color: "#777" }}>No blocks mined yet</p>
        ) : (
          recentBlocks.map((block) => (
            <div key={block.id} style={blockStyle}>
              <strong>Block #{block.id}</strong> — {block.timestamp}
              <ul>
                {block.transactions.map((t) => (
                  <li key={t.id}>
                    {t.batchNumber} → {t.pharmacy} ({t.status})
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}

        {/* Blockchain Logs */}
        <h3 style={{ marginTop: "30px" }}>View My Received Drugs</h3>
        <button style={buttonStyleAlt} onClick={getTransactions}>
          Get Transactions
        </button>

        {transactions.length > 0 && (
          <div style={{ marginTop: "20px", overflowY: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ backgroundColor: "#e3f2fd" }}>
                  <th style={thStyle}>Batch #</th>
                  <th style={thStyle}>Drug Name</th>
                  <th style={thStyle}>From</th>
                  <th style={thStyle}>To</th>
                  <th style={thStyle}>Tx Hash</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t, i) => (
                  <tr key={i}>
                    <td style={tdStyle}>{t.batchNumber}</td>
                    <td style={tdStyle}>{t.drugName || "—"}</td>
                    <td style={tdStyle}>{t.from}</td>
                    <td style={tdStyle}>{t.to}</td>
                    <td style={tdStyle}>
                      <a
                        href={`https://sepolia.etherscan.io/tx/${t.txHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        View
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// Styling
const containerStyle = {
  display: "flex",
  justifyContent: "center",
  padding: "40px",
  fontFamily: "Arial, sans-serif",
  backgroundColor: "#f0f4f8",
  minHeight: "100vh",
};

const dashboardStyle = {
  width: "90%",
  maxWidth: "900px",
  backgroundColor: "#fff",
  padding: "30px",
  borderRadius: "12px",
  boxShadow: "0 4px 15px rgba(0,0,0,0.1)",
};

const inputStyle = {
  display: "block",
  width: "100%",
  padding: "10px",
  marginBottom: "12px",
  borderRadius: "6px",
  border: "1px solid #ccc",
};

const buttonStyle = {
  backgroundColor: "#1e88e5",
  color: "#fff",
  border: "none",
  padding: "10px 20px",
  borderRadius: "6px",
  cursor: "pointer",
  width: "100%",
  fontWeight: "bold",
};

const buttonStyleAlt = { ...buttonStyle, backgroundColor: "#43a047" };

const blockStyle = {
  background: "#f5f5f5",
  padding: "10px",
  borderRadius: "8px",
  marginTop: "10px",
};

const thStyle = {
  borderBottom: "1px solid #ccc",
  padding: "8px",
};

const tdStyle = {
  borderBottom: "1px solid #eee",
  padding: "8px",
};
