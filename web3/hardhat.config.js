require("@nomicfoundation/hardhat-toolbox");
require("dotenv/config");

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  defaultNetwork: 'sepolia',
  networks: {
    hardhat: {},
    sepolia: {
      url: 'https://eth-sepolia.g.alchemy.com/public',
      ...(process.env.PRIVATE_KEY
        ? { accounts: [`0x${process.env.PRIVATE_KEY}`] }
        : {}),
    },
  },
  etherscan: {
    apiKey: {
      sepolia: process.env.ETHERSCAN_API_KEY || '',
    },
  },
  sourcify: {
    enabled: false,
  },
  paths: {
    artifacts: './artifacts-zk',
    cache: './cache-zk',
    sources: './contracts',
    tests: './test',
  },
  solidity: {
    version: '0.8.23',
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
};

/*
 * HOW TO VERIFY ON SEPOLIA ETHERSCAN
 * ─────────────────────────────────────────────────────────────────────────────
 * 1. Get a free API key at https://etherscan.io/register
 * 2. Add it to web3/.env:
 *      ETHERSCAN_API_KEY=your_key_here
 * 3. After deploying, run:
 *      npx hardhat verify --network sepolia <DEPLOYED_CONTRACT_ADDRESS>
 *
 * The constructor takes no arguments so no extra --constructor-args flag needed.
 * Re-verify after every redeployment.
 */
