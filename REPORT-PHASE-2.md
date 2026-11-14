# Phase 2 Report — Important Missing Features

**Completed:** Phase 2 (5 of 5 items)

---

## What was done

### 2.1 Working Search + Category Filters

**Contract:** Added `string category` to the `Campaign` struct and as a parameter to `createCampaign`.

**Context:** `publishCampaign` now passes `form.category` as the last param. `getCampaigns()` maps `c.category` out (falling back to `'Other'`).

**CreateCampaign.jsx:** Added `category` to form state (default `'Education'`) and a `<select>` dropdown with options: Education, Medical, Technology, Community, Creative, Environment, Other.

**Home.jsx:** Completely rewritten with:
- A live `<input>` search bar with `onChange` wired to `searchQuery` state
- `useMemo` filter that applies both the active category and the search query against campaign title and description
- Category pill buttons (All + 7 categories) that set `activeCategory` state

**Navbar.jsx:** Removed the old decorative search bar that had no functionality.

**DisplayCampaign.jsx:** Fixed the `navigate` URL from `/campaign-details/${campaign.title}` (broken) to `/campaign-details/${campaign.pId}`. Removed `uuidv4` dependency, using `campaign.pId` as the React key.

**Files changed:** `web3/contracts/FundCrypto.sol`, `client/src/context/index.jsx`, `client/src/pages/CreateCampaign.jsx`, `client/src/pages/Home.jsx`, `client/src/components/Navbar.jsx`, `client/src/components/DisplayCampaign.jsx`

---

### 2.2 Campaign Updates by Owner

**Contract:** Added `Update` struct `{ uint256 timestamp; string message; }`, `mapping(uint256 => Update[]) public campaignUpdates`, `postUpdate(uint256 _id, string memory _message)` restricted to campaign owner, `getUpdates(uint256 _id)` view function. Added `UpdatePosted` event.

**Context:** Added `postUpdate(pId, message)` and `getUpdates(pId)` functions, exposed in context value.

**CampaignDetails.jsx:** 
- Fetches updates on mount via `getUpdates`
- Renders a vertical timeline (green dot + date + message) below the Story section
- Shows a textarea + "Post Update" button to the campaign owner only

**Files changed:** `web3/contracts/FundCrypto.sol`, `client/src/context/index.jsx`, `client/src/pages/CampaignDetails.jsx`

---

### 2.3 Minimum Donation Guard

**Contract:** Added `uint256 public constant MIN_DONATION = 0.001 ether`. Replaced `require(msg.value > 0)` with `require(msg.value >= MIN_DONATION, "Donation below minimum (0.001 ETH)")`.

**CampaignDetails.jsx:** 
- Donation input now has `min={0.001}`, `step="0.001"`, placeholder shows the minimum
- `handleDonate` validates `parseFloat(amount) < MIN_DONATION` client-side before sending the transaction
- A hint text `"Minimum donation: 0.001 ETH"` is shown below the input

**Files changed:** `web3/contracts/FundCrypto.sol`, `client/src/pages/CampaignDetails.jsx`

---

### 2.4 Campaign Cancellation

**Contract:** Added `bool isCancelled` to `Campaign` struct. Added `cancelCampaign(uint256 _id)` restricted to campaign owner — sets `isCancelled = true`. `donateToCampaign` now checks `!c.isCancelled`. `claimRefund` allows refunds for cancelled campaigns regardless of deadline.

**Context:** Added `cancelCampaign(pId)`, mapped `isCancelled` in `getCampaigns()`, exposed in context value.

**CampaignDetails.jsx:**
- Red banner at top of page when campaign is cancelled
- "Cancel Campaign" button shown to owner only when campaign is active and not yet cancelled
- Donation panel shows "Campaign cancelled" state instead of the input
- Refund logic includes `campaign.isCancelled` check

**FundCard.jsx:**
- Receives `isCancelled` prop
- Shows red `CANCELLED` badge (absolute positioned top-right)
- Applies `opacity-60` to the entire card when cancelled
- Now also shows real `category` instead of hardcoded "Education"

**Files changed:** `web3/contracts/FundCrypto.sol`, `client/src/context/index.jsx`, `client/src/pages/CampaignDetails.jsx`, `client/src/components/FundCard.jsx`

---

### 2.5 Etherscan Contract Verification

Rewrote `web3/hardhat.config.js`:
- Added `require("@nomicfoundation/hardhat-verify")`
- Added `etherscan.apiKey.sepolia` reading from `process.env.ETHERSCAN_API_KEY`
- Removed zkSync config (not being used)
- Added detailed verification instructions in comments

To verify after the next redeployment:
```bash
# In web3/.env add:
ETHERSCAN_API_KEY=your_key_from_etherscan.io

# Then run:
npx hardhat verify --network sepolia <DEPLOYED_CONTRACT_ADDRESS>
```

**Files changed:** `web3/hardhat.config.js`

---

## Summary of files changed in Phase 2

| File | Change |
|---|---|
| `web3/contracts/FundCrypto.sol` | category, MIN_DONATION, Update struct, postUpdate, getUpdates, isCancelled, cancelCampaign |
| `web3/hardhat.config.js` | hardhat-verify plugin, etherscan API key config |
| `client/src/context/index.jsx` | postUpdate, getUpdates, cancelCampaign, isCancelled in map |
| `client/src/pages/Home.jsx` | Live search + category filter pills |
| `client/src/pages/CampaignDetails.jsx` | Updates timeline, post-update form, cancel button, cancelled banner, min donation |
| `client/src/pages/CreateCampaign.jsx` | Category dropdown |
| `client/src/components/FundCard.jsx` | Real category, CANCELLED badge, opacity for cancelled |
| `client/src/components/DisplayCampaign.jsx` | Fixed navigate URL to use pId, removed uuidv4 |
| `client/src/components/Navbar.jsx` | Removed decorative search bar |
