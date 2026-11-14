# Phase 1 Report — Critical Fixes

**Completed:** Phase 1 (3 of 3 items)

---

## What was done

### 1.1 Escrow + Refund Pattern in Smart Contract

Rewrote `web3/contracts/FundCrypto.sol` with a proper escrow model:

**Old behaviour:** `donateToCampaign` immediately forwarded ETH to the campaign owner via `call{value}`. Donors had no recourse if the campaign failed.

**New behaviour:** Donations stay inside the contract. Two new functions control fund release:

- `withdrawFunds(uint256 _id)` — callable only by the campaign owner, only after the deadline has passed and `amountCollected >= target`. Marks `withdrawn = true` to prevent double-withdrawal and transfers the full balance to the owner.
- `claimRefund(uint256 _id)` — callable by any donor, after the deadline, when either the goal was not met or the campaign was removed by admin. Uses a `contributions[campaignId][donorAddress]` mapping to track each donor's total and zeroes it before transferring (checks-effects-interactions pattern to prevent re-entrancy).

New state added to the contract:
- `mapping(uint256 => mapping(address => uint256)) public contributions` — per-campaign per-donor amounts
- `bool withdrawn` on the `Campaign` struct — prevents double-withdrawal
- `getContribution(uint256 _id, address _donor)` view function so the frontend can check how much a donor has in escrow

New events: `FundsWithdrawn`, `RefundClaimed`

Updated `client/src/context/index.jsx`:
- Added `withdrawFunds(pId)` — sends `withdrawFunds` tx
- Added `claimRefund(pId)` — sends `claimRefund` tx
- Added `getContribution(pId, address)` — reads contribution amount via `readContract`
- All three exposed in context value

**Files changed:** `web3/contracts/FundCrypto.sol`, `client/src/context/index.jsx`

---

### 1.2 Fix CampaignDetails Direct URL Access

**Old behaviour:** `CampaignDetails.jsx` read all campaign data from `useLocation().state`. Navigating directly to `/campaign-details/3` (e.g. from a shared link) gave `state = null` and crashed the page.

**New behaviour:**
- Added `useParams` to get the `id` from the URL
- On mount, if `navState` is null, calls `getCampaigns()` and finds the campaign at index `id` — no extra RPC call needed since campaigns are already loaded in context
- Shows a "Campaign not found" message with a home link if the ID doesn't exist
- `useLocation().state` still works as a cache when navigating from the campaign cards (skips the lookup)

Additionally rewrote the full `CampaignDetails.jsx` to wire up the new escrow actions:
- **Withdraw Funds panel** — shown to the campaign owner only when the campaign has ended and the goal was met and funds haven't been withdrawn yet
- **Claim Refund panel** — shown to donors when the campaign has ended without meeting the goal (or was removed) and their `contributions` balance is > 0. Fetches the donor's contribution on mount via `getContribution`.

**Files changed:** `client/src/pages/CampaignDetails.jsx`

---

### 1.3 Wallet Guard on Create Campaign

The wallet guard (`if (!address) return`) was already restored during Phase 0.4 when `CreateCampaign.jsx` was rewritten with the ToS signature flow. No additional changes needed here.

**Files changed:** None (already done in Phase 0.4)

---

## Summary of files changed in Phase 1

| File | Change |
|---|---|
| `web3/contracts/FundCrypto.sol` | Escrow pattern, withdrawFunds, claimRefund, contributions mapping, withdrawn flag |
| `client/src/context/index.jsx` | Added withdrawFunds, claimRefund, getContribution functions |
| `client/src/pages/CampaignDetails.jsx` | useParams fallback, Withdraw panel, Refund panel |

---

## Deployment note

The contract was significantly changed in both Phase 0 and Phase 1. Before these changes go live:
1. Compile with `npx hardhat compile` from the `web3/` directory
2. Deploy to Sepolia: `npx thirdweb deploy` or `npx hardhat run scripts/deploy.js --network sepolia`
3. Copy the new contract address into `client/src/context/index.jsx`
4. Copy the new ABI from `web3/artifacts-zk/contracts/FundCrypto.sol/FundCrypto.json` into `client/src/FundCrypto.json`
