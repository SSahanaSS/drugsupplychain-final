const hre = require("hardhat");

async function main() {
  console.log("Deploying DrugSupplyChainRBAC contract...");

  const DrugSupplyChainRBAC = await hre.ethers.getContractFactory("DrugSupplyChainRBAC");
  const contract = await DrugSupplyChainRBAC.deploy();

  await contract.waitForDeployment();

  console.log("Contract deployed to:", await contract.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});