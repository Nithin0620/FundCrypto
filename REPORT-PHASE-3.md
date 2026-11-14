# Phase 3 Report — UX and Profile Improvements

**Completed:** Phase 3 (4 of 4 items)

---

## What was done

### 3.1 Multi-Wallet Support

Rewrote `client/src/components/Navbar.jsx` to use Thirdweb v5's `ConnectButton` component instead of the custom `connectMetamask` button.

Wallets now supported:
- MetaMask (`io.metamask`)
- Coinbase Wallet (`com.coinbase.wallet`)
- WalletConnect (`walletConnect`)
- In-App Wallet (`inAppWallet`) — email/social login

The `ConnectButton` handles the full connect/disconnect/switch-network UI out of the box with `theme="dark"` matching the app's colour scheme. Both desktop and mobile nav drawers use it.

**Files changed:** `client/src/components/Navbar.jsx`

---

### 3.2 Better Profile Page

Rewrote `client/src/pages/Profile.jsx` from scratch. The old version was identical to Home but filtered by address.

New profile page has:

**Stats header:**
- Avatar placeholder
- Wallet address displayed with ENS resolution (see 3.3)
- Full address shown below
- "Copy" button that copies address to clipboard
- ETH Raised — sum of `amountCollected` across all user campaigns
- Campaign count
- Live ETH wallet balance via Thirdweb's `useWalletBalance` hook

**Tabs:**
- "My Campaigns" — campaigns the user created (existing behaviour)
- "Donated To" — campaigns where the user's address appears in the donators list; iterates `getCampaigns()` and filters by address match

**Files changed:** `client/src/pages/Profile.jsx`

---

### 3.3 ENS Name Resolution

Created `client/src/hooks/useENS.js` — a custom hook that:
- Takes an Ethereum address
- Calls `ethers.providers.JsonRpcProvider.lookupAddress(address)` against Ethereum mainnet (ENS is mainnet-only)
- Returns `{ ensName, display, loading }` where `display` is the ENS name if found, or `0x1234...abcd` truncated fallback
- Handles errors silently (no ENS = no crash)

Applied in:
- **CampaignDetails** — creator's address in the Creator section now shows ENS name if available
- **Profile** — the wallet address in the stats header shows ENS name if available

**Files changed:** `client/src/hooks/useENS.js`, `client/src/pages/CampaignDetails.jsx`, `client/src/pages/Profile.jsx`

---

### 3.4 Transaction Receipts via react-hot-toast

Added `react-hot-toast` to `client/package.json`.

Added `<Toaster>` to `client/src/index.js` with custom dark theme styling matching the app:
- Background: `#1c1c24`
- Border: `#3a3a43`
- Success icon: `#1dc071` (app green)
- Error icon: `#ef4444` (red)

Replaced every `alert()` call across the app:

| File | Old | New |
|---|---|---|
| `CampaignDetails.jsx` | `alert('Donation successful!')` | `toast.success(...)` with Etherscan tx link |
| `CampaignDetails.jsx` | `alert('user rejected')` etc. | `toast.error(...)` |
| `CampaignDetails.jsx` | `alert('Withdrawal failed')` | `toast.error(...)` |
| `CampaignDetails.jsx` | `alert('Refund claimed')` | `toast.success(...)` with tx link |
| `CampaignDetails.jsx` | `alert('Update posted')` | `toast.success(...)` |
| `CampaignDetails.jsx` | `alert('Campaign removed/cancelled')` | `toast.success/error(...)` |
| `CreateCampaign.jsx` | `alert('Please connect wallet')` | `toast.error(...)` |
| `CreateCampaign.jsx` | `alert('Sign the ToS')` | `toast.error(...)` |
| `CreateCampaign.jsx` | `alert('Campaign created')` | `toast.success(...)` |
| `CreateCampaign.jsx` | `alert('Invalid image URL')` | `toast.error(...)` |
| `Profile.jsx` | `alert('Address copied')` | `toast.success(...)` |

Donation and withdrawal success toasts render a JSX element with a clickable Etherscan link: `https://sepolia.etherscan.io/tx/<hash>`. The toast stays on screen for 6 seconds to give the user time to click it.

**Files changed:** `client/package.json`, `client/src/index.js`, `client/src/pages/CampaignDetails.jsx`, `client/src/pages/CreateCampaign.jsx`, `client/src/pages/Profile.jsx`

---

## Summary of files changed in Phase 3

| File | Change |
|---|---|
| `client/src/components/Navbar.jsx` | ConnectButton with 4 wallet options |
| `client/src/pages/Profile.jsx` | Stats header, tabs, wallet balance, ENS, toasts |
| `client/src/hooks/useENS.js` | New ENS resolution hook |
| `client/src/pages/CampaignDetails.jsx` | ENS for creator, all toasts with tx links |
| `client/src/pages/CreateCampaign.jsx` | All toasts |
| `client/src/index.js` | Toaster component added |
| `client/package.json` | react-hot-toast added |
