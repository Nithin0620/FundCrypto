// SPDX-License-Identifier: MIT
pragma solidity ^0.8.9;

contract FundCrypto {

    // ─── Admin ────────────────────────────────────────────────────────────────
    address public admin;
    bool public paused;

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin can call this");
        _;
    }

    modifier whenNotPaused() {
        require(!paused, "Contract is paused");
        _;
    }

    function pauseContract() external onlyAdmin { paused = true; }
    function unpauseContract() external onlyAdmin { paused = false; }

    // ─── Constants ────────────────────────────────────────────────────────────
    uint256 public constant MIN_DONATION = 0.001 ether;

    // ─── Structs ──────────────────────────────────────────────────────────────
    struct Campaign {
        address owner;
        string title;
        string description;
        uint256 target;
        uint256 deadline;
        uint256 amountCollected;
        string image;
        string category;
        address[] donators;
        uint256[] donations;
        bool isRemoved;
        bool withdrawn;
        bool isCancelled;
    }

    struct Update {
        uint256 timestamp;
        string message;
    }

    // ─── State ────────────────────────────────────────────────────────────────
    mapping(uint256 => Campaign) public campaigns;
    uint256 public numberOfCampaigns = 0;

    mapping(uint256 => mapping(address => uint256)) public contributions;
    mapping(uint256 => Update[]) public campaignUpdates;

    // ─── Events ───────────────────────────────────────────────────────────────
    event CampaignCreated(uint256 indexed campaignId, address indexed owner, string title, uint256 target, uint256 deadline);
    event DonationMade(uint256 indexed campaignId, address indexed donator, uint256 amount);
    event FundsWithdrawn(uint256 indexed campaignId, address indexed owner, uint256 amount);
    event RefundClaimed(uint256 indexed campaignId, address indexed donator, uint256 amount);
    event CampaignRemoved(uint256 indexed campaignId, address indexed removedBy);
    event CampaignCancelled(uint256 indexed campaignId, address indexed owner);
    event UpdatePosted(uint256 indexed campaignId, uint256 timestamp, string message);

    // ─── Constructor ──────────────────────────────────────────────────────────
    constructor() {
        admin = msg.sender;
        paused = false;
    }

    // ─── Create ───────────────────────────────────────────────────────────────
    function createCampaign(
        address _owner,
        string memory _title,
        string memory _description,
        uint256 _target,
        uint256 _deadline,
        string memory _image,
        string memory _category
    ) public whenNotPaused returns (uint256) {
        require(_deadline > block.timestamp, "Deadline must be in the future");
        require(_target > 0, "Target must be greater than 0");
        require(bytes(_title).length > 0, "Title cannot be empty");
        require(bytes(_description).length > 0, "Description cannot be empty");
        require(_owner != address(0), "Owner address cannot be zero");

        Campaign storage c = campaigns[numberOfCampaigns];
        c.owner = _owner;
        c.title = _title;
        c.description = _description;
        c.target = _target;
        c.deadline = _deadline;
        c.amountCollected = 0;
        c.image = _image;
        c.category = _category;
        c.isRemoved = false;
        c.withdrawn = false;
        c.isCancelled = false;

        emit CampaignCreated(numberOfCampaigns, _owner, _title, _target, _deadline);
        numberOfCampaigns++;
        return numberOfCampaigns - 1;
    }

    // ─── Donate (escrow) ──────────────────────────────────────────────────────
    function donateToCampaign(uint256 _id) public payable whenNotPaused {
        require(_id < numberOfCampaigns, "Campaign does not exist");
        require(msg.value >= MIN_DONATION, "Donation below minimum (0.001 ETH)");

        Campaign storage c = campaigns[_id];
        require(!c.isRemoved, "Campaign has been removed");
        require(!c.isCancelled, "Campaign has been cancelled");
        require(block.timestamp < c.deadline, "Campaign has ended");
        require(!c.withdrawn, "Campaign funds already withdrawn");

        c.donators.push(msg.sender);
        c.donations.push(msg.value);
        c.amountCollected += msg.value;
        contributions[_id][msg.sender] += msg.value;

        emit DonationMade(_id, msg.sender, msg.value);
    }

    // ─── Withdraw ─────────────────────────────────────────────────────────────
    function withdrawFunds(uint256 _id) public {
        require(_id < numberOfCampaigns, "Campaign does not exist");
        Campaign storage c = campaigns[_id];
        require(msg.sender == c.owner, "Only campaign owner can withdraw");
        require(block.timestamp >= c.deadline, "Campaign has not ended yet");
        require(c.amountCollected >= c.target, "Funding goal not reached");
        require(!c.withdrawn, "Funds already withdrawn");
        require(!c.isRemoved, "Campaign has been removed");

        c.withdrawn = true;
        uint256 amount = c.amountCollected;
        (bool sent, ) = payable(c.owner).call{value: amount}("");
        require(sent, "Withdrawal failed");
        emit FundsWithdrawn(_id, c.owner, amount);
    }

    // ─── Refund ───────────────────────────────────────────────────────────────
    function claimRefund(uint256 _id) public {
        require(_id < numberOfCampaigns, "Campaign does not exist");
        Campaign storage c = campaigns[_id];
        require(
            block.timestamp >= c.deadline || c.isRemoved || c.isCancelled,
            "Campaign still active"
        );
        require(
            c.amountCollected < c.target || c.isRemoved || c.isCancelled,
            "Goal was met - refunds not available"
        );
        require(!c.withdrawn, "Funds already withdrawn by owner");

        uint256 contributed = contributions[_id][msg.sender];
        require(contributed > 0, "No contribution to refund");

        contributions[_id][msg.sender] = 0;
        (bool sent, ) = payable(msg.sender).call{value: contributed}("");
        require(sent, "Refund transfer failed");
        emit RefundClaimed(_id, msg.sender, contributed);
    }

    // ─── Cancel (owner only, before deadline) ─────────────────────────────────
    function cancelCampaign(uint256 _id) public {
        require(_id < numberOfCampaigns, "Campaign does not exist");
        Campaign storage c = campaigns[_id];
        require(msg.sender == c.owner, "Only campaign owner can cancel");
        require(!c.isCancelled, "Already cancelled");
        require(!c.isRemoved, "Campaign has been removed");
        require(!c.withdrawn, "Funds already withdrawn");

        c.isCancelled = true;
        emit CampaignCancelled(_id, msg.sender);
    }

    // ─── Post update (owner only) ─────────────────────────────────────────────
    function postUpdate(uint256 _id, string memory _message) public {
        require(_id < numberOfCampaigns, "Campaign does not exist");
        require(msg.sender == campaigns[_id].owner, "Only campaign owner can post updates");
        require(bytes(_message).length > 0, "Message cannot be empty");

        campaignUpdates[_id].push(Update({
            timestamp: block.timestamp,
            message: _message
        }));

        emit UpdatePosted(_id, block.timestamp, _message);
    }

    function getUpdates(uint256 _id) public view returns (Update[] memory) {
        require(_id < numberOfCampaigns, "Campaign does not exist");
        return campaignUpdates[_id];
    }

    // ─── Admin ────────────────────────────────────────────────────────────────
    function removeCampaign(uint256 _id) external onlyAdmin {
        require(_id < numberOfCampaigns, "Campaign does not exist");
        require(!campaigns[_id].isRemoved, "Already removed");
        campaigns[_id].isRemoved = true;
        emit CampaignRemoved(_id, msg.sender);
    }

    // ─── Views ────────────────────────────────────────────────────────────────
    function getDonators(uint256 _id) public view returns (address[] memory, uint256[] memory) {
        require(_id < numberOfCampaigns, "Campaign does not exist");
        return (campaigns[_id].donators, campaigns[_id].donations);
    }

    function getCampaigns() public view returns (Campaign[] memory) {
        Campaign[] memory all = new Campaign[](numberOfCampaigns);
        for (uint256 i = 0; i < numberOfCampaigns; i++) all[i] = campaigns[i];
        return all;
    }

    function getCampaign(uint256 _id) public view returns (Campaign memory) {
        require(_id < numberOfCampaigns, "Campaign does not exist");
        return campaigns[_id];
    }

    function getContribution(uint256 _id, address _donor) public view returns (uint256) {
        return contributions[_id][_donor];
    }
}
