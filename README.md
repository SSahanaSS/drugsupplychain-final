# 💊 Blockchain-Based Drug Supply Chain

A **blockchain-based pharmaceutical supply chain management system** that enables secure, transparent, and tamper-resistant tracking of drugs from **manufacturer → distributor → pharmacy → customer** using Ethereum smart contracts.

The application uses **React.js** for the frontend, **Solidity** smart contracts for blockchain-based business logic, and **Hardhat** for smart contract development, testing, and deployment.

---

## 🏗️ Architecture

```text
                         Users
                           │
                           ▼
              ┌──────────────────────────┐
              │      React Frontend      │
              │   DrugSupplyChain-main   │
              │                          │
              │ • Login / Registration   │
              │ • Manufacturer Dashboard │
              │ • Distributor Dashboard  │
              │ • Pharmacy Dashboard     │
              │ • Customer Dashboard     │
              │ • Drug Tracking / QR     │
              └────────────┬─────────────┘
                           │
                        ethers.js
                           │
                           ▼
                       MetaMask
                           │
                           ▼
              ┌──────────────────────────┐
              │    Ethereum Network      │
              │                          │
              │  DrugSupplyChainRBAC     │
              │   Solidity Smart         │
              │      Contract             │
              └────────────┬─────────────┘
                           ▲
                           │
                     Hardhat / hh
                           │
              ┌────────────┴─────────────┐
              │                          │
          Contracts                  Scripts
              │                          │
              └──────────┬───────────────┘
                         │
                    Deployment
```

---

## 🔑 Key Features

### Manufacturer

* Create and register new drug batches.
* Store drug information on the blockchain.
* Assign batch numbers and QR codes.
* Transfer drug ownership to distributors.
* Track blockchain transactions.

### Distributor

* Receive drug batches from manufacturers.
* Transfer drug batches to pharmacies.
* Track supply-chain transactions.

### Pharmacy

* Receive drugs from distributors.
* Process customer purchases.
* Transfer drug ownership to customers.
* Record transactions on the blockchain.

### Customer

* View purchased drugs.
* Search drugs using batch numbers.
* Track the complete ownership journey.
* View manufacturer → distributor → pharmacy → customer history.
* Generate QR codes for drug tracking and verification.

---

## 🔐 Role-Based Access Control

The system implements **Role-Based Access Control (RBAC)** through the Solidity smart contract.

```text
                  RBAC
                   │
       ┌───────────┼───────────┐
       │           │           │
 Manufacturer  Distributor  Pharmacy
                              │
                              ▼
                          Customer
```

Different blockchain accounts are assigned specific roles, and the smart contract controls which operations each role can perform.

---

## ⛓️ Blockchain Workflow

The drug follows a predefined supply-chain path:

```text
Manufacturer
     │
     │ Create Drug
     ▼
Distributor
     │
     │ Transfer Drug
     ▼
Pharmacy
     │
     │ Sell / Transfer
     ▼
Customer
     │
     ▼
Track Drug Journey
```

Important drug transfers are recorded as blockchain transactions, providing a traceable ownership history.

---

## 📜 Smart Contract

The main Solidity contract is:

```text
DrugSupplyChainRBAC
```

The smart contract handles the core blockchain business logic, including:

* Role registration and management
* Drug creation
* Drug ownership transfers
* Batch tracking
* Drug pricing
* Ownership history
* Drug information retrieval
* Role-based permissions

Important functions include:

```text
registerRole()
addDrug()
getDrug()
getCurrentOwner()
getOwnershipHistory()
transferToDistributor()
transferToPharmacy()
purchaseByCustomer()
revokeRole()
```

---

## ⚒️ Hardhat

The `hh/` directory contains the **Hardhat blockchain development project**.

```text
hh/
├── contracts/
├── scripts/
├── artifacts/
├── cache/
├── hardhat.config.js
├── package.json
└── package-lock.json
```

Hardhat is used for:

* Solidity smart-contract development
* Smart-contract testing
* Contract deployment
* Blockchain development configuration
* Generating contract artifacts and ABI

The deployed contract's ABI and address are used by the React frontend to interact with the blockchain.

---

## 🖥️ React Frontend

The frontend is located inside:

```text
DrugSupplyChain-main/
```

### Main Components

```text
src/
├── components/
│   ├── login.js
│   ├── register.js
│   ├── manudb.js
│   ├── distridb.js
│   ├── pharmadb.js
│   ├── custodb.js
│   └── visualiser.js
│
├── contract/
│   └── drugsupplychainrbac.js
│
├── App.js
├── App.css
└── index.js
```

The React frontend provides:

* User interface and navigation
* MetaMask wallet connection
* Role-specific dashboards
* Drug management
* Supply-chain tracking
* QR-code generation
* Blockchain interaction through ethers.js

---

## 🔗 Web3 Integration

The frontend communicates with the Ethereum smart contract using **ethers.js**.

```text
React
  │
  │ ethers.js
  ▼
MetaMask
  │
  ▼
Ethereum Network
  │
  ▼
DrugSupplyChainRBAC
```

The frontend uses the deployed contract's **address and ABI** to call smart-contract functions and retrieve blockchain data.

---

## 📱 Drug Tracking & QR Verification

Customers can search for a drug using its **batch number** and retrieve its ownership history.

```text
Batch Number
     ↓
Smart Contract
     ↓
Ownership History
     ↓
Manufacturer
     ↓
Distributor
     ↓
Pharmacy
     ↓
Customer
     ↓
QR Code
```

This provides an easy way to visualize and verify the recorded journey of a drug batch.

---

## 📊 Blockchain Traceability

The system uses blockchain transactions and events to track drug movement.

Examples include:

```text
DrugCreated
DrugTransferred
RoleAssigned
RoleRevoked
```

These records provide a transparent history of the drug's movement through the supply chain.

---

## 🛠️ Technology Stack

### Frontend

* React.js
* React Router
* ethers.js
* QRCode React
* CSS

### Blockchain

* Ethereum
* Solidity
* Hardhat
* MetaMask

### Development

* Node.js
* npm

---

## 📂 Project Structure

```text
drugsupplychain-final/
│
├── DrugSupplyChain-main/          # React Frontend
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── login.js
│   │   │   ├── register.js
│   │   │   ├── manudb.js
│   │   │   ├── distridb.js
│   │   │   ├── pharmadb.js
│   │   │   ├── custodb.js
│   │   │   └── visualiser.js
│   │   │
│   │   ├── contract/
│   │   │   └── drugsupplychainrbac.js
│   │   └── App.js
│   │
│   ├── package.json
│   └── package-lock.json
│
├── hh/                             # Hardhat Project
│   ├── contracts/                  # Solidity contracts
│   ├── scripts/                    # Deployment scripts
│   ├── artifacts/                  # Contract artifacts
│   ├── cache/                      # Hardhat cache
│   ├── hardhat.config.js
│   ├── package.json
│   └── package-lock.json
│
└── .gitignore
```

---

## 🚀 Application Workflow

1. **Register** — Users connect their MetaMask wallet and register for an appropriate role.
2. **Create Drug** — The manufacturer creates a drug batch through the smart contract.
3. **Transfer to Distributor** — The manufacturer transfers the batch to a distributor.
4. **Transfer to Pharmacy** — The distributor transfers the batch to a pharmacy.
5. **Customer Purchase** — The pharmacy processes the customer's purchase.
6. **Track Drug** — The customer searches for the batch number to retrieve its history.
7. **Verify** — A QR code can be generated for drug tracking.

---

## 🔒 Why Blockchain?

The project uses blockchain to improve transparency and traceability across the pharmaceutical supply chain.

Key benefits include:

* Tamper-resistant records
* End-to-end traceability
* Role-based permissions
* Transparent ownership history
* Decentralized transaction records
* QR-based product verification

---

## 🎯 Project Objective

The objective is to build a **transparent and traceable pharmaceutical supply-chain system** where drug ownership and movement are recorded on the blockchain and can be verified by authorized participants and customers.

---

## 👩‍💻 Technologies Used

**React.js • JavaScript • Solidity • Hardhat • Ethereum • ethers.js • MetaMask • QRCode React**
