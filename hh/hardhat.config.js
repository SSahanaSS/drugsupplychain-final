require("@nomicfoundation/hardhat-toolbox");

module.exports = {
  solidity: "0.8.20",
  networks: {
    hardhat: {
      mining: {
        auto: false,  // IMPORTANT: Disable auto-mining
        interval: 0
      }
    }
  }
};