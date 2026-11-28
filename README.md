# FundCrypto

FundCrypto is a decentralized crowdfunding dApp built with React and Solidity. Campaigns, donations, withdrawals, refunds, and admin actions are handled on-chain through the `FundCrypto` smart contract, while the frontend uses Thirdweb to connect wallets and interact with the deployed contract.

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Repository Structure](#repository-structure)
- [Smart Contract Summary](#smart-contract-summary)
- [Frontend Contract Configuration](#frontend-contract-configuration)
- [Prerequisites](#prerequisites)
- [Local Setup](#local-setup)
- [Running the Frontend](#running-the-frontend)
- [Smart Contract Development](#smart-contract-development)
- [Vercel Deployment (Frontend)](#vercel-deployment-frontend)
- [Environment / Security Notes](#environment--security-notes)
- [Common Issues & Fixes](#common-issues--fixes)
- [Known Limitations / Notes](#known-limitations--notes)
- [Available Scripts](#available-scripts)
- [License / Attribution](#license--attribution)

## Overview

The project is split into two main parts:

- `client/`: React frontend (Create React App + Tailwind CSS + Thirdweb)
- `web3/`: Hardhat/Thirdweb smart-contract workspace containing the Solidity contract

The current frontend is configured for **Sepolia** and reads/writes campaign data directly from the blockchain. There is no traditional backend database in this repository.

## Features

### Campaigns
- Create campaigns with title, description, target, deadline, category, and image URL
- Browse all campaigns on the home page
- Search campaigns by title/description
- Filter campaigns by category
- View campaign details by route (`/campaign-details/:id`) with on-chain fallback loading
- Share campaign links (copy link / Twitter/X intent)

### Donations & Funds
- Donate ETH to active campaigns (minimum donation: `0.001 ETH`)
- Contract holds donations in escrow
- Campaign owner can withdraw funds only when:
  - deadline has passed
  - funding goal is met
  - campaign is not withdrawn/removed
- Donors can claim refunds when:
  - deadline passed and goal not met, or
  - campaign was cancelled/removed
  - and owner has not withdrawn funds

### Campaign Management
- Campaign owners can post on-chain updates
- Campaign owners can cancel their campaign before deadline (enables donor refunds)
- Admin can remove campaigns (contract `admin` is deployer)
- Contract supports pause/unpause by admin

### Wallet / UX
- Wallet connection via Thirdweb `ConnectButton` (MetaMask, Coinbase Wallet, WalletConnect, in-app wallet)
- Protected routes for `/create-campaign` and `/profile`
- Profile page shows wallet balance, created campaigns, and campaigns donated to
- Push notification hook/integration code exists (`@pushprotocol/restapi`)
- ENS display hook exists for resolving/displaying addresses

## Tech Stack

### Frontend (`client/`)
- React 18
- React Router 6
- Tailwind CSS 3
- Thirdweb SDK / React (`thirdweb`, `@thirdweb-dev/react`)
- Ethers v5 (dependency present)
- Recharts (campaign analytics charts)
- React Hot Toast
- React Helmet
- React App Rewired + `config-overrides.js` (webpack 5 Node polyfills for web3 deps)

### Smart Contract (`web3/`)
- Solidity `^0.8.9` (contract) / Hardhat config compiles with `0.8.23`
- Hardhat 2
- `@nomicfoundation/hardhat-toolbox`
- `@thirdweb-dev/contracts`
- dotenv

## Repository Structure

```text
.
├── client/                     # React frontend
│   ├── public/
│   ├── src/
│   │   ├── assets/             # SVG/PNG assets
│   │   ├── components/         # UI components (Navbar, Sidebar, FundCard, etc.)
│   │   ├── constants/          # Nav links/constants
│   │   ├── context/            # Thirdweb contract/context integration
│   │   ├── hooks/              # ENS / Push hooks
│   │   ├── pages/              # Home, Profile, CreateCampaign, CampaignDetails
│   │   ├── utils/              # Date/percentage helpers
│   │   ├── App.jsx
│   │   ├── FundCrypto.json     # ABI used by frontend
│   │   └── index.js
│   ├── config-overrides.js     # Webpack polyfills for CRA5 + web3 deps
│   ├── package.json
│   └── .npmrc                  # legacy-peer-deps=true
├── web3/                       # Smart contract workspace
│   ├── contracts/
│   │   └── FundCrypto.sol
│   ├── scripts/
│   │   └── deploy.js           # Legacy/stale script (see notes)
│   ├── hardhat.config.js
│   └── package.json
├── PLAN.md
└── README.md
```

## Smart Contract Summary

Contract: `web3/contracts/FundCrypto.sol`

### Key Constants / State
- `MIN_DONATION = 0.001 ether`
- `admin` set in constructor to deployer
- `paused` flag for admin pause/unpause
- Campaigns stored in `mapping(uint256 => Campaign)`
- Contributions tracked per campaign/donor for refunds

### Main Functions
- `createCampaign(...)`
- `donateToCampaign(uint256 _id)` (payable, escrowed in contract)
- `withdrawFunds(uint256 _id)` (owner only, goal met, after deadline)
- `claimRefund(uint256 _id)` (donors, failed/cancelled/removed cases)
- `cancelCampaign(uint256 _id)` (owner)
- `postUpdate(uint256 _id, string _message)` / `getUpdates(uint256 _id)`
- `removeCampaign(uint256 _id)` (admin)
- `pauseContract()` / `unpauseContract()` (admin)
- `getCampaigns()`, `getCampaign(uint256)`, `getDonators(uint256)`, `getContribution(uint256,address)`

### Events
- `CampaignCreated`
- `DonationMade`
- `FundsWithdrawn`
- `RefundClaimed`
- `CampaignRemoved`
- `CampaignCancelled`
- `UpdatePosted`

## Frontend Contract Configuration

The frontend currently uses a hardcoded contract config in `client/src/context/index.jsx`:

- Chain: Sepolia
- Address: `0x16772F7cBC56937E9EDBb1482fD9ed33a0BD95fc`
- ABI: `client/src/FundCrypto.json`
- Thirdweb client ID: hardcoded in context/navbar/profile

If you redeploy the contract, update:
1. `client/src/context/index.jsx` contract address
2. `client/src/FundCrypto.json` ABI (from compile artifact if ABI changed)

## Prerequisites

- Node.js 18+ recommended (project has been used with newer Node versions; install deps with legacy peer handling where needed)
- npm
- A browser wallet (MetaMask etc.) for interacting with the dApp
- Sepolia ETH for testing donations/transactions
- Thirdweb account/API keys for deployment (if deploying contract via thirdweb CLI)

## Local Setup

### 1. Clone Repository

```bash
git clone https://github.com/Nithin0620/FundCrypto.git
cd FundCrypto
```

### 2. Install Frontend Dependencies

```bash
cd client
npm install
```

`client/.npmrc` includes `legacy-peer-deps=true` because this CRA 5 project has peer dependency conflicts with newer transitive packages.

### 3. Install Contract Dependencies

```bash
cd ../web3
npm install
```

## Running the Frontend

From `client/`:

```bash
npm start
```

Build production bundle:

```bash
npm run build
```

The client uses `react-app-rewired` (see `client/config-overrides.js`) to provide webpack 5 polyfills needed by web3 dependencies.

## Smart Contract Development

### Compile

From `web3/`:

```bash
npx hardhat compile
```

### Deploy (Thirdweb - recommended for this repo)

```bash
cd web3
npx thirdweb deploy -k <YOUR_THIRDWEB_SECRET_KEY>
```

- Complete browser flow and select **Sepolia** (or desired supported network)
- `FundCrypto` constructor takes no arguments
- After deployment, update frontend contract address/ABI as noted above

Get Thirdweb secret key from: https://thirdweb.com/dashboard/settings/api-keys  
Use the **Secret Key** for CLI deploy, not the public Client ID.

### Hardhat Network Config Notes

`web3/hardhat.config.js` is configured with:
- default network: `sepolia`
- RPC: `https://eth-sepolia.g.alchemy.com/public`
- optional `PRIVATE_KEY` env var for Sepolia accounts
- optional `ETHERSCAN_API_KEY`

Create `web3/.env` only if you need Hardhat network/account-based scripts:

```env
PRIVATE_KEY=<64_hex_private_key_without_0x>
ETHERSCAN_API_KEY=<optional>
```

`PRIVATE_KEY` is optional for compile because account config is conditionally added.

## Vercel Deployment (Frontend)

When deploying to Vercel, set the **Root Directory** to `client`.

### Build Settings
- Framework preset: Create React App (or auto-detected)
- Build command: `npm run build`
- Output directory: `build`

### Important Notes
- `client/.npmrc` should be committed (legacy peer deps)
- `client/config-overrides.js` must be present for web3 polyfills
- Build can be slow due to web3 bundle size
- Vercel sets `CI=true`; lint warnings can fail builds

## Environment / Security Notes

### Safe to expose (frontend)
- Contract address (public on-chain anyway)
- Thirdweb Client ID (public, but should be domain-restricted in Thirdweb dashboard)

### Do NOT expose
- Thirdweb Secret Key
- Wallet private keys
- `web3/.env` secrets

Add domain restrictions for your Thirdweb Client ID in the Thirdweb dashboard (localhost + Vercel domain).

## Common Issues & Fixes

### 1. `npm install` ERESOLVE (client or web3)
- Cause: strict peer dependency resolution with CRA/legacy deps
- Fix: use `npm install --legacy-peer-deps`, or keep `client/.npmrc` with `legacy-peer-deps=true`

### 2. `Cannot find module 'ajv/dist/compile/codegen'`
- Cause: broken `ajv`/`ajv-keywords` layout from peer conflicts in CRA 5
- Fix: ensure `ajv` devDependency + eslint ajv override in `client/package.json` (already configured)

### 3. Webpack 5 polyfill errors (`http`, `vm`, etc.)
- Cause: CRA 5/webpack 5 no longer polyfills Node core modules
- Fix: `client/config-overrides.js` + `react-app-rewired` scripts + required polyfill packages (already configured)

### 4. Vercel build fails on ESLint warnings
- Cause: `CI=true` treats warnings as errors
- Fix: resolve unused vars / hook dependency warnings before pushing

### 5. `npx thirdweb deploy` asks for `-k`
- Cause: thirdweb CLI needs Secret Key
- Fix: `npx thirdweb deploy -k <secret-key>` from `web3/`

## Known Limitations / Notes

- No backend/database; all campaign state is on-chain
- Contract address and Thirdweb client ID are hardcoded in frontend source (can be moved to env vars later)
- `web3/scripts/deploy.js` is stale and not aligned with current `FundCrypto` constructor (constructor has no args). Prefer `npx thirdweb deploy`
- Some dependencies are old/deprecated (CRA/react-scripts ecosystem); warnings during install/build are expected
- Bundle size is large due to web3 dependencies

## Available Scripts

### Client (`client/package.json`)
- `npm start` — start dev server (`react-app-rewired start`)
- `npm run build` — production build (`react-app-rewired build`)
- `npm run eject` — eject CRA config

### Web3 (`web3/package.json`)
- `npm run build` — `npx hardhat compile`
- `npm run deploy` — `npx thirdweb@latest deploy`
- `npm run publish` — `npx thirdweb@latest publish`

## License / Attribution

This repository currently does not include an explicit license file. Add one if you plan to distribute or open-source it formally.
