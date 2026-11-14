# Phase 0 Report — Auth (No Backend)

**Completed:** Phase 0 (4 of 4 items)

---

## What was done

### 0.1 Protected Routes
Created `client/src/components/ProtectedRoute.jsx` — a wrapper component that checks the connected wallet address from context. If no wallet is connected, it renders a lock-icon prompt with a "Connect Wallet" button instead of the page content. No redirect is used; the user stays on the URL but sees the gate.

Wrapped `/profile` and `/create-campaign` in `App.jsx` with this component. The home page and campaign details remain public.

**Files changed:** `client/src/components/ProtectedRoute.jsx`, `client/src/App.jsx`

---

### 0.2 Session Persistence
Added the `autoConnect` prop to `ThirdwebProvider` in `client/src/index.js`. Thirdweb v5 uses this to restore the last connected wallet from `localStorage` on page load, so users don't have to reconnect after every refresh.

**Files changed:** `client/src/index.js`

---

### 0.3 Contract Admin Role
Updated `web3/contracts/FundCrypto.sol`:
- Added `address public admin` state variable, set to `msg.sender` in the constructor
- Added `onlyAdmin` modifier
- Added `whenNotPaused` modifier
- Added `pauseContract()` and `unpauseContract()` functions gated by `onlyAdmin`
- Added `removeCampaign(uint256 _id)` gated by `onlyAdmin` — sets `isRemoved = true` on the campaign struct (non-destructive flag)
- Added `isRemoved` boolean to the `Campaign` struct
- `donateToCampaign` now checks `!campaign.isRemoved` before accepting donations
- Added `CampaignRemoved` event

Updated `client/src/context/index.jsx`:
- Reads `admin` address from the contract via `useReadContract`
- Derives `isAdmin` boolean by comparing the connected address to the admin address (case-insensitive)
- Exposes `removeCampaign(pId)` function that calls the contract
- `getCampaigns()` filters out removed campaigns before returning to the UI

Updated `client/src/components/Navbar.jsx`:
- Reads `isAdmin` from context
- Shows a purple `ADMIN` badge next to the profile icon when the connected wallet is the admin

Updated `client/src/pages/CampaignDetails.jsx`:
- Added `handleRemoveCampaign()` with a confirmation dialog before calling the contract
- Shows a red "Remove Campaign (Admin)" button in the creator section, visible only to the admin wallet

**Files changed:** `web3/contracts/FundCrypto.sol`, `client/src/context/index.jsx`, `client/src/components/Navbar.jsx`, `client/src/pages/CampaignDetails.jsx`

---

### 0.4 Creator Terms-of-Service Signature
Rewrote `client/src/pages/CreateCampaign.jsx`:
- Added `tosChecked` and `tosSigned` state
- A checkbox renders the ToS text. Unchecking it resets the signed state
- When checked, a "Sign Terms with Wallet" button appears. Clicking it calls `account.signMessage()` via `useActiveWallet()` from Thirdweb v5 — this triggers a MetaMask signature prompt with the message: `"I agree to FundCrypto's terms: campaigns must be legitimate and funds used as described. Wallet: <address>"`
- On successful signature, a green tick confirms it
- The submit button is visually disabled (opacity 50%) and blocked in `handleSubmit` until the ToS has been signed
- Restored the wallet connection guard (`if (!address)`) at the top of `handleSubmit`

**Files changed:** `client/src/pages/CreateCampaign.jsx`

---

## Summary of files changed in Phase 0

| File | Change |
|---|---|
| `client/src/components/ProtectedRoute.jsx` | Created (new file) |
| `client/src/App.jsx` | Added ProtectedRoute around /profile and /create-campaign |
| `client/src/index.js` | Added autoConnect to ThirdwebProvider |
| `web3/contracts/FundCrypto.sol` | Added admin, pause, removeCampaign, isRemoved |
| `client/src/context/index.jsx` | Added isAdmin, adminAddress, removeCampaign |
| `client/src/components/Navbar.jsx` | Added ADMIN badge |
| `client/src/pages/CampaignDetails.jsx` | Added Remove Campaign button for admin |
| `client/src/pages/CreateCampaign.jsx` | Added ToS checkbox + wallet signature flow |

---

## What still needs doing before deploying

The contract changes in 0.3 require a redeployment to Sepolia. After redeployment:
1. Update the contract address in `client/src/context/index.jsx`
2. Update `client/src/FundCrypto.json` with the new ABI (copy from `web3/artifacts-zk` after compile)
3. The deployer address becomes the admin automatically (via the constructor)
