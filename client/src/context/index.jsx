/* global BigInt */
import React, { useContext, createContext } from "react";
import {
  useActiveAccount,
  useReadContract,
  useSendTransaction,
  useConnect,
} from "thirdweb/react";
import { sepolia } from "thirdweb/chains";
import { createWallet } from "thirdweb/wallets";
import {
  getContract,
  prepareContractCall,
  createThirdwebClient,
  toWei,
  toEther,
  readContract,
} from "thirdweb";

import contractABI from "../FundCrypto.json";

const StateContext = createContext();

export const StateContextProvider = ({ children }) => {
  const client = createThirdwebClient({
    clientId: "595d28d6cc301f4dd7c24bf6f5fda355",
  });

  const contract = getContract({
    client,
    chain: sepolia,
    address: "0x148415669a843c11eaa548e9ab4be9e5836a315a",
    abi: contractABI.abi,
  });

  const wallet = createWallet("io.metamask");
  const { connect } = useConnect();
  const account = useActiveAccount();
  const address = account?.address;

  // ─── Admin ─────────────────────────────────────────────────────────────────
  const { data: adminAddress } = useReadContract({
    contract,
    method: "admin",
    params: [],
  });

  const isAdmin =
    address && adminAddress
      ? address.toLowerCase() === adminAddress.toLowerCase()
      : false;

  // ─── Wallet connection ─────────────────────────────────────────────────────
  const connectMetamask = async () => {
    await connect(async () => {
      await wallet.connect({ client, chain: sepolia });
      return wallet;
    });
  };

  // ─── Validation ────────────────────────────────────────────────────────────
  const validateCampaignData = (form) => {
    const errors = [];
    if (!form.title?.trim()) errors.push("Title is required");
    if (!form.description?.trim()) errors.push("Description is required");
    if (!form.target || parseFloat(form.target) <= 0)
      errors.push("Target amount must be greater than 0");
    if (!form.deadline) errors.push("Deadline is required");
    else {
      const deadlineDate = new Date(form.deadline);
      if (isNaN(deadlineDate.getTime()) || deadlineDate <= new Date()) {
        errors.push("Deadline must be a valid future date");
      }
    }
    if (!form.image?.trim()) errors.push("Image URL is required");
    return errors;
  };

  const testContractConnection = async () => {
    try {
      await readContract({ contract, method: "getCampaigns", params: [] });
      return true;
    } catch {
      return false;
    }
  };

  // ─── Campaign actions ──────────────────────────────────────────────────────
  const { mutateAsync: sendTxCreateCampaign } = useSendTransaction();

  const publishCampaign = async (form) => {
    if (!address) throw new Error("Please connect your wallet first");
    if (!(await testContractConnection()))
      throw new Error("Contract connection failed");

    const validationErrors = validateCampaignData(form);
    if (validationErrors.length > 0)
      throw new Error(validationErrors.join(", "));

    const targetWei =
      typeof form.target === "string" ? toWei(form.target) : form.target;

    const [year, month, day] = form.deadline.split("-").map(Number);
    const deadlineDate = new Date(Date.UTC(year, month - 1, day, 23, 59, 59));
    const deadlineInSeconds = Math.floor(deadlineDate.getTime() / 1000);

    if (deadlineInSeconds <= Math.floor(Date.now() / 1000))
      throw new Error("Deadline must be in the future");

    const transaction = prepareContractCall({
      contract,
      method: "createCampaign",
      params: [
        address,
        form.title.trim(),
        form.description.trim(),
        targetWei,
        BigInt(deadlineInSeconds),
        form.image.trim(),
        (form.category || 'Other').trim(),
      ],
    });

    return await sendTxCreateCampaign(transaction);
  };

  // ─── Read campaigns ────────────────────────────────────────────────────────
  const { data: campaignsData } = useReadContract({
    contract,
    method: "getCampaigns",
    params: [],
  });

  const getCampaigns = () =>
    campaignsData
      ? campaignsData
          .map((c, i) => ({
            owner: c.owner,
            title: c.title,
            description: c.description,
            target: toEther(c.target),
            deadline: Number(c.deadline),
            amountCollected: toEther(c.amountCollected),
            image: c.image,
            category: c.category || 'Other',
            isRemoved: c.isRemoved,
            withdrawn: c.withdrawn,
            isCancelled: c.isCancelled,
            pId: i,
          }))
          .filter((c) => !c.isRemoved)
      : [];

  const getUserCampaigns = () =>
    address ? getCampaigns().filter((c) => c.owner === address) : [];

  // ─── Donate ────────────────────────────────────────────────────────────────
  const { mutateAsync: sendTxDonate } = useSendTransaction();

  const donate = async (pId, amount) => {
    if (!address) throw new Error("Please connect your wallet first");
    if (!amount || parseFloat(amount) <= 0)
      throw new Error("Invalid donation amount");

    const transaction = prepareContractCall({
      contract,
      method: "donateToCampaign",
      params: [BigInt(pId)],
      value: toWei(amount.toString()),
    });

    return await sendTxDonate(transaction);
  };

  // ─── Withdraw funds (owner, goal met, after deadline) ─────────────────────
  const { mutateAsync: sendTxWithdraw } = useSendTransaction();

  const withdrawFunds = async (pId) => {
    const transaction = prepareContractCall({
      contract,
      method: "withdrawFunds",
      params: [BigInt(pId)],
    });
    return await sendTxWithdraw(transaction);
  };

  // ─── Claim refund (donor, goal not met OR removed, after deadline) ─────────
  const { mutateAsync: sendTxRefund } = useSendTransaction();

  const claimRefund = async (pId) => {
    const transaction = prepareContractCall({
      contract,
      method: "claimRefund",
      params: [BigInt(pId)],
    });
    return await sendTxRefund(transaction);
  };

  const getContribution = async (pId, donorAddress) => {
    const data = await readContract({
      contract,
      method: "getContribution",
      params: [BigInt(pId), donorAddress],
    });
    return toEther(data);
  };

  // ─── Admin: remove campaign ────────────────────────────────────────────────
  const { mutateAsync: sendTxAdmin } = useSendTransaction();

  const removeCampaign = async (pId) => {
    if (!isAdmin) throw new Error("Only admin can remove campaigns");

    const transaction = prepareContractCall({
      contract,
      method: "removeCampaign",
      params: [BigInt(pId)],
    });

    return await sendTxAdmin(transaction);
  };

  // ─── Post update (owner only) ──────────────────────────────────────────────
  const { mutateAsync: sendTxUpdate } = useSendTransaction();

  const postUpdate = async (pId, message) => {
    if (!address) throw new Error("Please connect your wallet first");
    const transaction = prepareContractCall({
      contract,
      method: "postUpdate",
      params: [BigInt(pId), message],
    });
    return await sendTxUpdate(transaction);
  };

  const getUpdates = async (pId) => {
    const data = await readContract({
      contract,
      method: "getUpdates",
      params: [BigInt(pId)],
    });
    return data
      ? data.map((u) => ({
          timestamp: Number(u.timestamp),
          message: u.message,
        }))
      : [];
  };

  // ─── Cancel campaign (owner only) ─────────────────────────────────────────
  const { mutateAsync: sendTxCancel } = useSendTransaction();

  const cancelCampaign = async (pId) => {
    if (!address) throw new Error("Please connect your wallet first");
    const transaction = prepareContractCall({
      contract,
      method: "cancelCampaign",
      params: [BigInt(pId)],
    });
    return await sendTxCancel(transaction);
  };

  // ─── Donations hook ────────────────────────────────────────────────────────
  const useGetDonations = (pId, contract) => {
    const { data, isLoading, error } = useReadContract({
      contract,
      method: "getDonators",
      params: [BigInt(pId)],
    });

    const donations = data
      ? data[0].map((donator, i) => ({
          donator,
          donation: toEther(data[1][i]),
        }))
      : [];

    return { donations, isLoading, error };
  };

  return (
    <StateContext.Provider
      value={{
        address,
        contract,
        connectMetamask,
        createCampaign: publishCampaign,
        getCampaigns,
        getUserCampaigns,
        donate,
        getDonations: useGetDonations,
        removeCampaign,
        withdrawFunds,
        claimRefund,
        getContribution,
        postUpdate,
        getUpdates,
        cancelCampaign,
        isAdmin,
        adminAddress,
        isConnected: !!address,
        testContractConnection,
      }}
    >
      {children}
    </StateContext.Provider>
  );
};

export const useStateContext = () => useContext(StateContext);
