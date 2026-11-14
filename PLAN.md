# FundCrypto — Improvement Plan

> Items are ordered by priority. Complete Phase 0 auth items first since they are pure frontend/contract changes with no dependencies. Then Phase 1, since the contract changes require a redeployment that everything else builds on.

---

## Phase 0 — Auth (No Backend Required)

### 0.1. Protected Routes
**Why:** `/create-campaign` and `/profile` are accessible to anyone, even without a wallet connected. Users can land on these pages, fill forms, and only hit an error at transaction time.

**Changes:**
- Create a `ProtectedRoute` wrapper component that checks `address` from context
- If no wallet is connected, show a "Connect your wallet to continue" screen instead of the page content
- Wrap `/create-campaign` and `/profile` routes with it in `App.jsx`
- No redirect needed — just a clean in-place prompt with a Connect button

---

### 0.2. Session Persistence (Auto-Reconnect)
**Why:** Every page refresh disconnects the wallet, forcing the user to reconnect manually. This is a poor UX and makes the app feel broken.

**Changes:**
- Thirdweb v5 supports auto-reconnect via the `autoConnect` prop on `ThirdwebProvider`
- Add `autoConnect` to the `ThirdwebProvider` in `index.js`
- This restores the last connected wallet from localStorage on page load with no backend involved

---

### 0.3. Contract Admin Role
**Why:** There is currently no way to pause the contract, remove fraudulent campaigns, or perform any admin action. One bad actor can spam campaigns with no recourse.

**Contract changes:**
- Add an `address public admin` state variable set to `msg.sender` in the constructor
- Add an `onlyAdmin` modifier
- Add `pauseContract()` and `unpauseContract()` functions gated by `onlyAdmin`
- Add a `removeCampaign(uint256 _id)` function gated by `onlyAdmin` that marks a campaign as removed (do not delete — just flag it)
- Block donations and display of removed/paused campaigns

**Frontend changes:**
- If the connected wallet matches the admin address, show an admin badge or indicator in the navbar
- On CampaignDetails, show a "Remove Campaign" button only for the admin wallet

---

### 0.4. Creator Terms-of-Service Signature
**Why:** Anyone can create a campaign with no accountability. A signed message ties the creator's wallet to an agreement before their first campaign goes live.

**Changes:**
- Before submitting the create campaign form, prompt the user to sign a message: `"I agree to FundCrypto's terms: campaigns must be legitimate and funds used as described."`
- Use Thirdweb's `useActiveWallet().signMessage()` to get the signature client-side
- Store the signature alongside the campaign (can be passed as a param or just logged — no backend needed)
- Show a ToS checkbox on the create campaign form; disable the submit button until signed

---

## Phase 1 — Critical Fixes (Do First)

### 1. Escrow + Refund Pattern in Smart Contract
**Why:** Funds currently go straight to the campaign owner on every donation. If the campaign fails to reach its goal, donors lose their money with no recourse. This is the biggest trust and safety issue.

**Contract changes:**
- Remove the direct `call{value: amount}` transfer from `donateToCampaign`
- Hold all donations inside the contract mapped per campaign
- Add `withdrawFunds(uint256 _id)` — callable only by the campaign owner, only after `deadline` has passed and `amountCollected >= target`
- Add `claimRefund(uint256 _id)` — callable by any donor, only after `deadline` has passed and `amountCollected < target`; refunds their total contribution
- Track each donor's contribution amount in a `mapping(uint256 => mapping(address => uint256))` for refund lookups

**Frontend changes:**
- Add a "Withdraw Funds" button on CampaignDetails visible only to the campaign owner after goal is met
- Add a "Claim Refund" button visible to donors if the campaign deadline passed without meeting the goal
- Wire both to new contract functions via `prepareContractCall`

---

### 2. Fix CampaignDetails Direct URL Access
**Why:** The page reads campaign data from `useLocation().state`, which is `null` when navigating directly to `/campaign-details/:id` (e.g. shared links). This crashes the page for anyone who didn't click from the homepage.

**Changes:**
- Use the `:id` route param (`useParams`) to fetch the campaign directly from the contract using `getCampaign(id)`
- Use `useLocation().state` as a cache (skip the fetch if state is already populated)
- Show a proper loading state while fetching
- Show a not-found message if the campaign ID doesn't exist on-chain

---

### 3. Wallet Guard on Create Campaign Form
**Why:** The wallet connection check is commented out in `CreateCampaign.jsx`. Users can fill the entire form and only hit the error when the transaction is attempted.

**Changes:**
- Uncomment and restore the `if (!address)` guard at the top of `handleSubmit`
- Additionally, redirect unauthenticated users away from `/create-campaign` immediately on page load using a `useEffect` check
- Show a "Connect your wallet to create a campaign" prompt instead of the form when not connected

---

## Phase 2 — Important Missing Features

### 4. Working Search with Category Filters
**Why:** The search bar is purely decorative — no `onChange`, no filtering logic.

**Changes:**
- Add a `searchQuery` state in `Home.jsx` and wire it to the search input's `onChange`
- Filter the `campaigns` array client-side by title and description matching the query
- Add a `category` field to the contract's `Campaign` struct (string, e.g. "Education", "Medical", "Tech", "Community", "Creative")
- Pass category when calling `createCampaign` and add a category selector to the create form
- Add filter pill buttons on the Home page to filter campaigns by category

---

### 5. Campaign Updates by Owner
**Why:** Donors have no visibility into what happens after they donate. Progress updates are a core trust feature on every traditional crowdfunding platform.

**Contract changes:**
- Add an `Update` struct with `timestamp` and `message` fields
- Add `mapping(uint256 => Update[]) public campaignUpdates`
- Add `postUpdate(uint256 _id, string memory _message)` function — restricted to campaign owner

**Frontend changes:**
- Display updates timeline on CampaignDetails below the story section
- Show a "Post Update" form on CampaignDetails visible only to the campaign owner

---

### 6. No Minimum Donation Guard
**Why:** `msg.value > 0` allows donations of 1 wei, which is effectively spam and pollutes the donators list.

**Contract change:**
- Add a constant `uint256 public constant MIN_DONATION = 0.001 ether`
- Replace `require(msg.value > 0, ...)` with `require(msg.value >= MIN_DONATION, "Minimum donation is 0.001 ETH")`

**Frontend change:**
- Update the donation input's `min` attribute and placeholder to reflect the minimum
- Show a validation error client-side before the transaction is sent

---

### 7. Campaign Cancellation by Owner
**Why:** Owners currently can't stop a campaign once created. If they made an error or no longer need the funds, the campaign stays live forever.

**Contract changes:**
- Add `isCancelled` boolean to the `Campaign` struct
- Add `cancelCampaign(uint256 _id)` restricted to the campaign owner; sets `isCancelled = true`
- Block donations to cancelled campaigns in `donateToCampaign`
- If using escrow (Phase 1), allow donors to claim refunds from cancelled campaigns regardless of deadline

**Frontend changes:**
- Show a "Cancel Campaign" button on CampaignDetails for the owner
- Mark cancelled campaigns visually in the campaign cards (grey out or badge)
- Exclude cancelled campaigns from the main listing by default with an option to show them

---

### 8. Verify Contract on Sepolia Etherscan
**Why:** An unverified contract is a red flag to anyone who checks. Verification lets donors read the source code and builds trust.

**Steps:**
- Add `@nomicfoundation/hardhat-verify` to `web3/package.json`
- Add an `etherscan` config block to `hardhat.config.js` with a Sepolia API key from [etherscan.io](https://etherscan.io)
- Run `npx hardhat verify --network sepolia <CONTRACT_ADDRESS>` after any redeployment
- Note: must be re-verified every time the contract is redeployed

---

## Phase 3 — UX and Profile Improvements

### 9. Multi-Wallet Support
**Why:** Only MetaMask is supported. WalletConnect and Coinbase Wallet together cover the majority of remaining Web3 users.

**Changes:**
- Replace the single `createWallet("io.metamask")` call with Thirdweb's `ConnectButton` component or a wallet picker modal
- Support at minimum: MetaMask, WalletConnect, Coinbase Wallet
- Thirdweb v5 supports this with minimal config change in the connect flow

---

### 10. Better Profile Page
**Why:** The profile page is currently identical to the home page but filtered by address. It tells the owner nothing useful.

**Changes:**
- Show a summary header: wallet address (with copy button), total ETH raised across all campaigns, number of campaigns created
- Add a "Campaigns I've Donated To" tab — requires querying each campaign's donators list and filtering for the connected address
- Show wallet ETH balance using Thirdweb's `useWalletBalance` hook
- ENS name resolution: use `ethers.provider.lookupAddress(address)` to show `.eth` name if the user has one, falling back to the truncated hex address

---

### 11. ENS Name Resolution Everywhere
**Why:** Raw hex addresses like `0x148415669a843c11eaa548e9ab4be9e5836a315a` are hard to read and impersonal. ENS names make the platform feel human.

**Changes:**
- Create a `useENS(address)` custom hook that calls `provider.lookupAddress(address)` and returns the ENS name or a truncated address fallback
- Use this hook in CampaignDetails (creator section), donators list, and Profile page

---

### 12. Transaction Receipt After Donation
**Why:** After a successful donation the user gets an `alert()`. They have no way to track the transaction or confirm it went through.

**Changes:**
- Replace all `alert()` calls with proper in-app toast notifications (e.g. `react-hot-toast` or a custom component)
- After a successful donation, show the transaction hash as a link to Sepolia Etherscan (`https://sepolia.etherscan.io/tx/<hash>`)
- After a failed transaction, show a human-readable error (not the raw ethers error string)

---

## Phase 4 — Growth Features

### 13. Social Sharing per Campaign
**Why:** Campaigns live and die by distribution. There's currently no way to share a campaign.

**Changes:**
- Each campaign needs a stable URL — this is already possible once Phase 1 fix #2 is done (direct URL access works)
- Add a "Share" button on CampaignDetails that copies the URL to clipboard and offers Twitter/X share with pre-filled text
- Add Open Graph meta tags dynamically per campaign (title, description, image) using `react-helmet` for link previews on social platforms

---

### 14. Web3 Push Notifications
**Why:** Campaign owners have no way to know when they receive a donation. Email isn't available in Web3, but [Push Protocol](https://push.org/) fills this gap — users opt in with their wallet.

**Changes:**
- Integrate Push Protocol SDK
- When a campaign is created, subscribe the owner's address to a notification channel
- Trigger a notification to the owner when `DonationMade` event fires (via a lightweight backend listener or Push's notification API)
- Add a notification bell icon in the navbar for users who have opted in

---

### 15. Analytics Dashboard per Campaign
**Why:** Owners have no visibility into donation trends over time.

**Changes:**
- Add a "Stats" tab on CampaignDetails (visible to owner only, or public)
- Use `Recharts` to show:
  - Cumulative donations over time (using `DonationMade` event timestamps)
  - Top donors by amount
  - Daily donation bar chart
- Pull historical event data using Thirdweb's `getContractEvents` or a direct RPC `getLogs` call

---

## Tracking

| # | Feature | Phase | Status |
|---|---------|-------|--------|
| 0.1 | Protected routes | 0 | ✅ Done |
| 0.2 | Session persistence (auto-reconnect) | 0 | ✅ Done |
| 0.3 | Contract admin role | 0 | ✅ Done |
| 0.4 | Creator ToS signature | 0 | ✅ Done |
| 1 | Escrow + refund pattern | 1 | ✅ Done |
| 2 | Fix direct URL access on campaign details | 1 | ✅ Done |
| 3 | Wallet guard on create campaign | 1 | ✅ Done |
| 4 | Search + category filters | 2 | ✅ Done |
| 5 | Campaign updates by owner | 2 | ✅ Done |
| 6 | Minimum donation guard | 2 | ✅ Done |
| 7 | Campaign cancellation | 2 | ✅ Done |
| 8 | Verify contract on Etherscan | 2 | ✅ Done |
| 9 | Multi-wallet support | 3 | ✅ Done |
| 10 | Better profile page | 3 | ✅ Done |
| 11 | ENS name resolution | 3 | ✅ Done |
| 12 | Transaction receipt / toasts | 3 | ✅ Done |
| 13 | Social sharing | 4 | ✅ Done |
| 14 | Push notifications | 4 | ✅ Done |
| 15 | Analytics dashboard | 4 | ✅ Done |
