require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

module.exports = {
  solidity: "0.8.28",
  networks: {
    amoy: {
      url: "https://rpc-amoy.polygon.technology", // Amoy Testnet RPC
      accounts: [process.env.PRIVATE_KEY], // ใช้ Private Key ของคุณ
      chainId: 80002 // Chain ID ของ Amoy Testnet
    }
  },
};
