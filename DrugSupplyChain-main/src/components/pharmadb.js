import React, { useState, useEffect } from "react";
import { BrowserProvider, Contract } from "ethers";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "../contract/drugsupplychainrbac";

const PharmaDB = () => {
  const [account, setAccount] = useState(null);
  const [contract, setContract] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [batchNumber, setBatchNumber] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [selectedDrug, setSelectedDrug] = useState(null);

  // 🧩 Initialize Wallet + Contract
  useEffect(() => {
    const init = async () => {
      try {
        if (window.ethereum) {
          const provider = new BrowserProvider(window.ethereum);
          const signer = await provider.getSigner();
          const addr = await signer.getAddress();
          setAccount(addr);
          const c = new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
          setContract(c);
          console.log("✅ Contract and account initialized:", addr);
        } else {
          console.error("❌ MetaMask not detected");
        }
      } catch (err) {
        console.error("Init error:", err);
      }
    };
    init();
  }, []);

  // 📦 Load Transactions
  const loadTransactions = async () => {
    if (!contract || !account) {
      console.warn("⚠️ Contract or account not initialized yet.");
      return;
    }

    setLoading(true);
    try {
      console.log("📦 Fetching all transactions...");
      const filter = contract.filters.DrugTransferred();
      const logs = await contract.queryFilter(filter, 0, "latest");

      const parsed = await Promise.all(
        logs.map(async (log) => {
          const batchNum = log.args.batchNumber;
          const toAddr = log.args.to;
          const fromAddr = log.args.from;

          let drug = {};
          try {
            const d = await contract.getDrug(batchNum);
            drug = {
              name: d.drugName,
              manufacturer: d.manufacturer,
              composition: d.composition,
              currentOwner: d.currentOwner,
              productionDate: d.productionDate,
              expiryDate: d.expiryDate,
              price: d.price?.toString?.() || d.price,
              qrCode: d.qrCode,
            };
          } catch (err) {
            console.warn(`⚠️ Failed to fetch details for batch ${batchNum}`, err);
          }

          return {
            batchNumber: batchNum,
            from: fromAddr,
            to: toAddr,
            txHash: log.transactionHash,
            ...drug,
          };
        })
      );

      const sentToAccount = parsed.filter(
        (tx) => tx.to && tx.to.toLowerCase() === account.toLowerCase()
      );

      setTransactions(sentToAccount);
      console.log("✅ Transactions sent to current account:", sentToAccount);
    } catch (err) {
      console.error("Transaction Fetch Error:", err);
    } finally {
      setLoading(false);
    }
  };

  // 🚀 Send Drug to Mempool (WITHOUT mining)
  const sendDrugToCustomer = async () => {
    if (!batchNumber || !customerAddress) {
      alert("Please enter batch number and customer address.");
      return;
    }

    if (!contract || !account) {
      alert("Wallet not connected or contract not ready.");
      return;
    }

    try {
      console.log(`🚀 Sending drug ${batchNumber} to customer ${customerAddress}...`);

      // Send transaction to mempool WITHOUT waiting for confirmation
      const tx = await contract.purchaseByCustomer(batchNumber, customerAddress);
      
      console.log("📥 Transaction sent to mempool:", tx.hash);

      // Save to localStorage for visualizer
      const pendingTxs = JSON.parse(localStorage.getItem('pendingTransactions') || '[]');
      
      const newTx = {
        hash: tx.hash,
        function: "purchaseByCustomer",
        from: account,
        to: customerAddress,
        batchNumber: batchNumber,
        role: "Customer",
        timestamp: new Date().toLocaleString(),
        data: tx.data,
        gasLimit: tx.gasLimit?.toString(),
        value: tx.value?.toString()
      };

      pendingTxs.push(newTx);
      localStorage.setItem('pendingTransactions', JSON.stringify(pendingTxs));

      console.log("✅ Transaction added to mempool:", newTx);
      
      alert(
        `✅ Transaction sent to mempool!\n\n` +
        `Function: purchaseByCustomer\n` +
        `Batch: ${batchNumber}\n` +
        `Customer: ${customerAddress.slice(0, 6)}...${customerAddress.slice(-4)}\n` +
        `TX Hash: ${tx.hash.slice(0, 10)}...${tx.hash.slice(-8)}\n\n` +
        `Go to Visualizer page and click "⛏️ Mine Block" to confirm it.`
      );

      // Clear inputs
      setBatchNumber("");
      setCustomerAddress("");
      
    } catch (err) {
      console.error("❌ Error sending transaction:", err);
      
      if (err.code === 4001 || err.code === "ACTION_REJECTED") {
        alert("Transaction rejected by user");
      } else {
        alert("Error sending drug to customer: " + err.message);
      }
    }
  };

  // 📋 View Drug Details
  const viewDrugDetails = (drug) => {
    setSelectedDrug(drug);
  };

  const closeModal = () => {
    setSelectedDrug(null);
  };

  // 🖥️ UI
  return (
    <div style={{ padding: "20px", fontFamily: "Poppins, sans-serif", color: "#222" }}>
      <h2 style={{ color: "#1e3a8a", marginBottom: "10px" }}>💊 PharmaDB Dashboard</h2>

      {/* Send Drug Form */}
      <div style={{ marginBottom: "20px", background: "#f0f9ff", padding: "20px", borderRadius: "10px", border: "2px solid #3b82f6" }}>
        <h3 style={{ color: "#2563eb", marginBottom: "15px" }}>Send Drug to Customer</h3>
        <input
          type="text"
          placeholder="Batch Number"
          value={batchNumber}
          onChange={(e) => setBatchNumber(e.target.value)}
          style={inputStyle}
        />
        <input
          type="text"
          placeholder="Customer Address (0x...)"
          value={customerAddress}
          onChange={(e) => setCustomerAddress(e.target.value)}
          style={inputStyle}
        />
        <button
          onClick={sendDrugToCustomer}
          style={btnPrimary}
        >
          📥 Send to Mempool
        </button>
        <p style={{ fontSize: "12px", color: "#64748b", marginTop: "10px", lineHeight: "1.6" }}>
          💡 <strong>Note:</strong> Transaction will be sent to mempool. Go to Visualizer to mine the block.
        </p>
      </div>

      <button
        onClick={loadTransactions}
        style={btnSecondary}
      >
        {loading ? "Loading..." : "📊 Load Transactions"}
      </button>

      <p style={{ marginTop: "10px", color: "#444" }}>
        Connected Account:{" "}
        <b style={{ color: "#16a34a" }}>
          {account ? account : "Not connected"}
        </b>
      </p>

      {transactions.length > 0 ? (
        <div style={{ marginTop: "20px", overflowX: "auto" }}>
          <table style={tableStyle}>
            <thead style={{ backgroundColor: "#f3f4f6" }}>
              <tr>
                <th style={thStyle}>Batch No.</th>
                <th style={thStyle}>Drug Name</th>
                <th style={thStyle}>Manufacturer</th>
                <th style={thStyle}>From</th>
                <th style={thStyle}>To</th>
                <th style={thStyle}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx, index) => (
                <tr key={index} style={{ borderBottom: "1px solid #eee" }}>
                  <td style={tdStyle}>{tx.batchNumber.toString()}</td>
                  <td style={tdStyle}>{tx.name || "N/A"}</td>
                  <td style={tdStyle}>{tx.manufacturer || "N/A"}</td>
                  <td style={tdStyle}>{tx.from.slice(0, 6)}...{tx.from.slice(-4)}</td>
                  <td style={tdStyle}>{tx.to.slice(0, 6)}...{tx.to.slice(-4)}</td>
                  <td style={tdStyle}>
                    <button
                      onClick={() => viewDrugDetails(tx)}
                      style={btnView}
                    >
                      👁️ View Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        !loading && <p style={{ marginTop: "20px", color: "#9ca3af" }}>⚠️ No transactions found.</p>
      )}

      {/* Drug Details Modal */}
      {selectedDrug && (
        <div style={modalOverlay} onClick={closeModal}>
          <div style={modalContent} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <h3 style={{ color: "#1e3a8a", margin: 0 }}>💊 Drug Details</h3>
              <button onClick={closeModal} style={closeButton}>✖</button>
            </div>
            
            <div style={detailsGrid}>
              <div style={detailItem}>
                <span style={detailLabel}>Batch Number:</span>
                <span style={detailValue}>{selectedDrug.batchNumber.toString()}</span>
              </div>
              
              <div style={detailItem}>
                <span style={detailLabel}>Drug Name:</span>
                <span style={detailValue}>{selectedDrug.name || "N/A"}</span>
              </div>
              
              <div style={detailItem}>
                <span style={detailLabel}>Manufacturer:</span>
                <span style={detailValue}>{selectedDrug.manufacturer || "N/A"}</span>
              </div>
              
              <div style={detailItem}>
                <span style={detailLabel}>Composition:</span>
                <span style={detailValue}>{selectedDrug.composition || "N/A"}</span>
              </div>
              
              <div style={detailItem}>
                <span style={detailLabel}>Production Date:</span>
                <span style={detailValue}>{selectedDrug.productionDate || "N/A"}</span>
              </div>
              
              <div style={detailItem}>
                <span style={detailLabel}>Expiry Date:</span>
                <span style={detailValue}>{selectedDrug.expiryDate || "N/A"}</span>
              </div>
              
              <div style={detailItem}>
                <span style={detailLabel}>Price:</span>
                <span style={detailValue}>{selectedDrug.price || "N/A"} Wei</span>
              </div>
              
              <div style={detailItem}>
                <span style={detailLabel}>QR Code:</span>
                <span style={detailValue}>{selectedDrug.qrCode || "N/A"}</span>
              </div>
              
              <div style={detailItem}>
                <span style={detailLabel}>Current Owner:</span>
                <span style={detailValue}>{selectedDrug.currentOwner ? `${selectedDrug.currentOwner.slice(0, 10)}...${selectedDrug.currentOwner.slice(-8)}` : "N/A"}</span>
              </div>
              
              <div style={detailItem}>
                <span style={detailLabel}>Transaction From:</span>
                <span style={detailValue}>{selectedDrug.from ? `${selectedDrug.from.slice(0, 10)}...${selectedDrug.from.slice(-8)}` : "N/A"}</span>
              </div>
              
              <div style={detailItem}>
                <span style={detailLabel}>Transaction To:</span>
                <span style={detailValue}>{selectedDrug.to ? `${selectedDrug.to.slice(0, 10)}...${selectedDrug.to.slice(-8)}` : "N/A"}</span>
              </div>
              
              <div style={detailItem}>
                <span style={detailLabel}>Transaction Hash:</span>
                <span style={detailValue}>{selectedDrug.txHash ? `${selectedDrug.txHash.slice(0, 10)}...${selectedDrug.txHash.slice(-8)}` : "N/A"}</span>
              </div>
            </div>
            
            <button onClick={closeModal} style={{ ...btnPrimary, marginTop: "20px", width: "100%" }}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// 🔹 Styles
const inputStyle = {
  display: "block",
  margin: "8px 0",
  padding: "12px",
  width: "100%",
  maxWidth: "400px",
  borderRadius: "6px",
  border: "1px solid #cbd5e1",
  fontSize: "14px",
};

const btnPrimary = {
  padding: "12px 24px",
  backgroundColor: "#2563eb",
  color: "white",
  border: "none",
  borderRadius: "8px",
  cursor: "pointer",
  fontSize: "16px",
  fontWeight: "bold",
  marginTop: "10px",
};

const btnSecondary = {
  padding: "10px 18px",
  backgroundColor: "#4b5563",
  color: "white",
  border: "none",
  borderRadius: "8px",
  cursor: "pointer",
  fontSize: "15px",
  marginTop: "10px",
};

const btnView = {
  padding: "6px 12px",
  backgroundColor: "#10b981",
  color: "white",
  border: "none",
  borderRadius: "6px",
  cursor: "pointer",
  fontSize: "13px",
  fontWeight: "600",
};

const modalOverlay = {
  position: "fixed",
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: "rgba(0, 0, 0, 0.7)",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  zIndex: 1000,
};

const modalContent = {
  backgroundColor: "#fff",
  padding: "30px",
  borderRadius: "12px",
  maxWidth: "700px",
  width: "90%",
  maxHeight: "80vh",
  overflowY: "auto",
  boxShadow: "0 10px 40px rgba(0,0,0,0.3)",
};

const closeButton = {
  background: "none",
  border: "none",
  fontSize: "24px",
  cursor: "pointer",
  color: "#64748b",
  padding: "0",
};

const detailsGrid = {
  display: "grid",
  gridTemplateColumns: "1fr",
  gap: "15px",
};

const detailItem = {
  display: "flex",
  flexDirection: "column",
  gap: "5px",
  padding: "12px",
  backgroundColor: "#f9fafb",
  borderRadius: "6px",
  border: "1px solid #e5e7eb",
};

const detailLabel = {
  fontSize: "12px",
  fontWeight: "600",
  color: "#6b7280",
  textTransform: "uppercase",
  letterSpacing: "0.5px",
};

const detailValue = {
  fontSize: "14px",
  color: "#111827",
  fontWeight: "500",
  wordBreak: "break-word",
};

const tableStyle = {
  width: "100%",
  borderCollapse: "collapse",
  border: "1px solid #ddd",
  borderRadius: "8px",
  overflow: "hidden",
  marginTop: "20px",
};

const thStyle = {
  textAlign: "left",
  padding: "12px 10px",
  fontWeight: "600",
  color: "#374151",
  borderBottom: "2px solid #ccc",
  backgroundColor: "#f9fafb",
};

const tdStyle = {
  padding: "10px",
  fontSize: "14px",
  color: "#111827",
  backgroundColor: "#fff",
};

export default PharmaDB;