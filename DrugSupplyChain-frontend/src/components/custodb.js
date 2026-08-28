import React, { useState, useEffect } from "react";
import { BrowserProvider, Contract } from "ethers";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "../contract/drugsupplychainrbac";
import { QRCodeCanvas } from "qrcode.react"; // npm install qrcode.react

const CustomerDashboard = () => {
  const [account, setAccount] = useState(null);
  const [contract, setContract] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [batchNumber, setBatchNumber] = useState("");
  const [journey, setJourney] = useState([]);
  const [loadingJourney, setLoadingJourney] = useState(false);
  const [qrData, setQrData] = useState("");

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
        } else {
          console.error("❌ No MetaMask detected");
        }
      } catch (err) {
        console.error("Init error:", err);
      }
    };
    init();
  }, []);

  // Load drugs transferred to this customer
  const loadMyDrugs = async () => {
    if (!contract || !account) return;

    try {
      const filter = contract.filters.DrugTransferred();
      const logs = await contract.queryFilter(filter, 0, "latest");

      const parsed = await Promise.all(
        logs.map(async (log) => {
          const batchNum = log.args.batchNumber;
          const toAddr = log.args.to;
          const fromAddr = log.args.from;

          let drugDetails = {};
          try {
            const d = await contract.getDrug(batchNum);
            drugDetails = { name: d.drugName };
          } catch {}

          return {
            batchNumber: batchNum,
            from: fromAddr,
            to: toAddr,
            txHash: log.transactionHash,
            ...drugDetails,
          };
        })
      );

      const sentToMe = parsed.filter(
        (tx) => tx.to && tx.to.toLowerCase() === account.toLowerCase()
      );

      setTransactions(sentToMe);
    } catch (err) {
      console.error("Transaction Fetch Error:", err);
    }
  };

  // View journey for a batch and generate QR
  const viewJourney = async () => {
    if (!contract || !batchNumber) return;
    setLoadingJourney(true);
    setJourney([]);
    setQrData("");

    try {
      const filter = contract.filters.DrugTransferred();
      const logs = await contract.queryFilter(filter, 0, "latest");
      const batchLogs = logs.filter(
        (log) => log.args.batchNumber.toString() === batchNumber.toString()
      );

      if (batchLogs.length === 0) {
        alert("No transfers found for this batch number.");
        setLoadingJourney(false);
        return;
      }

      const provider = new BrowserProvider(window.ethereum);

      const journeyData = await Promise.all(
        batchLogs.map(async (log) => {
          const block = await provider.getBlock(log.blockNumber);
          return {
            from: log.args.from,
            to: log.args.to,
            txHash: log.transactionHash,
            timestamp: new Date(block.timestamp * 1000).toLocaleString(),
          };
        })
      );

      setJourney(journeyData);

      // Create a table-like string for QR
      let qrString = `Batch Number: ${batchNumber}\n\nJourney:\nFrom\t|\tTo\t|\tTimestamp\t|\tTxHash\n`;
      qrString += journeyData
        .map(
          (step) =>
            `${step.from}\t|\t${step.to}\t|\t${step.timestamp}\t|\t${step.txHash}`
        )
        .join("\n");

      setQrData(qrString);
    } catch (err) {
      console.error("Journey fetch error:", err);
    } finally {
      setLoadingJourney(false);
    }
  };

  return (
    <div style={{ padding: "20px", fontFamily: "Arial, sans-serif" }}>
      <h2>Customer Dashboard</h2>
      <p><strong>Connected Account:</strong> {account || "Not connected"}</p>

      <button onClick={loadMyDrugs} style={buttonStyle}>Load My Drugs</button>

      {transactions.length > 0 && (
        <div style={{ marginTop: "20px" }}>
          <h3>Drugs Transferred to Me:</h3>
          <ul>
            {transactions.map((tx, idx) => (
              <li key={idx}>
                <strong>Batch:</strong> {tx.batchNumber} | 
                <strong>Drug:</strong> {tx.name || "N/A"} | 
                <strong>From:</strong> {tx.from}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div style={{ marginTop: "30px" }}>
        <h3>View Drug Journey & QR</h3>
        <input
          placeholder="Enter Batch Number"
          value={batchNumber}
          onChange={(e) => setBatchNumber(e.target.value)}
          style={inputStyle}
        />
        <button onClick={viewJourney} disabled={!batchNumber} style={buttonStyle}>
          View Journey
        </button>

        {loadingJourney && <p>Loading journey...</p>}

        {journey.length > 0 && (
          <div style={{ marginTop: "20px" }}>
            <h4>Journey Details:</h4>
            {/* <table style={{ borderCollapse: "collapse", width: "100%" }}>
              <thead>
                <tr>
                  <th style={thStyle}>From</th>
                  <th style={thStyle}>To</th>
                  <th style={thStyle}>Timestamp</th>
                  <th style={thStyle}>TxHash</th>
                </tr>
              </thead>
              <tbody>
                {journey.map((step, idx) => (
                  <tr key={idx}>
                    <td style={tdStyle}>{step.from}</td>
                    <td style={tdStyle}>{step.to}</td>
                    <td style={tdStyle}>{step.timestamp}</td>
                    <td style={tdStyle}>{step.txHash}</td>
                  </tr>
                ))}
              </tbody>
            </table> */}

            <div style={{ marginTop: "20px" }}>
              <h4>Scan QR to view journey:</h4>
              {qrData && <QRCodeCanvas value={qrData} size={300} />}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Styles
const buttonStyle = {
  backgroundColor: "#1e88e5",
  color: "#fff",
  border: "none",
  padding: "10px 20px",
  borderRadius: "6px",
  cursor: "pointer",
  marginTop: "10px",
};

const inputStyle = {
  padding: "8px 12px",
  borderRadius: "6px",
  border: "1px solid #ccc",
  marginRight: "10px",
};

const thStyle = {
  border: "1px solid #ccc",
  padding: "8px",
  backgroundColor: "#f0f0f0",
  textAlign: "left",
};

const tdStyle = {
  border: "1px solid #ccc",
  padding: "8px",
  textAlign: "left",
};

export default CustomerDashboard;
