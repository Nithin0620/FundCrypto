import React, { useState, useEffect } from 'react';
import { useWalletBalance } from 'thirdweb/react';
import { createThirdwebClient } from 'thirdweb';
import { sepolia } from 'thirdweb/chains';

import { useStateContext } from '../context';
import DisplayCampaigns from '../components/DisplayCampaign';
import useENS from '../hooks/useENS';
import toast from 'react-hot-toast';

const client = createThirdwebClient({ clientId: '595d28d6cc301f4dd7c24bf6f5fda355' });

const Profile = () => {
  const { address, contract, getUserCampaigns, getCampaigns, getDonations } = useStateContext();

  const { display: ensDisplay } = useENS(address);

  const [isLoading, setIsLoading] = useState(false);
  const [myCampaigns, setMyCampaigns] = useState([]);
  const [donatedTo, setDonatedTo] = useState([]);
  const [activeTab, setActiveTab] = useState('created');

  const { data: balanceData } = useWalletBalance({ client, chain: sepolia, address });

  useEffect(() => {
    if (contract && address) {
      setIsLoading(true);
      const created = getUserCampaigns();
      setMyCampaigns(created);

      // Find campaigns the user has donated to
      const all = getCampaigns();
      const contributed = all.filter((c) =>
        c.donators ? c.donators.some((d) => d.toLowerCase() === address.toLowerCase()) : false
      );
      setDonatedTo(contributed);
      setIsLoading(false);
    }
  }, [address, contract]);

  const totalRaised = myCampaigns.reduce((sum, c) => sum + parseFloat(c.amountCollected || 0), 0);
  const shortAddress = address ? `${address.slice(0, 6)}...${address.slice(-4)}` : '';

  const copyAddress = () => {
    navigator.clipboard.writeText(address);
    toast.success('Address copied!');
  };

  if (!address) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <p className="font-epilogue text-[16px] text-[#808191]">Connect your wallet to view your profile.</p>
      </div>
    );
  }

  return (
    <div>
      {/* Stats header */}
      <div className="w-full flex flex-col sm:flex-row gap-4 mb-8 p-6 bg-[#1c1c24] rounded-[10px]">
        <div className="w-[72px] h-[72px] rounded-full bg-[#2c2f32] flex items-center justify-center shrink-0">
          <span className="text-[28px]">👤</span>
        </div>
        <div className="flex flex-col gap-1 flex-1">
          <div className="flex items-center gap-2">
            <p className="font-epilogue font-semibold text-[16px] text-white break-all">{ensDisplay}</p>
            <button onClick={copyAddress} className="text-[#808191] hover:text-white transition-colors text-[12px]">
              📋 Copy
            </button>
          </div>
          <p className="font-epilogue text-[13px] text-[#808191] break-all">{address}</p>
        </div>
        <div className="flex flex-wrap gap-6 items-center">
          <div className="text-center">
            <p className="font-epilogue font-bold text-[20px] text-white">{myCampaigns.length}</p>
            <p className="font-epilogue text-[12px] text-[#808191]">Campaigns</p>
          </div>
          <div className="text-center">
            <p className="font-epilogue font-bold text-[20px] text-white">{totalRaised.toFixed(4)}</p>
            <p className="font-epilogue text-[12px] text-[#808191]">ETH Raised</p>
          </div>
          <div className="text-center">
            <p className="font-epilogue font-bold text-[20px] text-white">
              {balanceData ? parseFloat(balanceData.displayValue).toFixed(4) : '—'}
            </p>
            <p className="font-epilogue text-[12px] text-[#808191]">ETH Balance</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-3 mb-6">
        {['created', 'donated'].map((tab) => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-5 py-2 rounded-full font-epilogue text-[13px] font-medium transition-colors
              ${activeTab === tab ? 'bg-[#1dc071] text-white' : 'bg-[#2c2f32] text-[#808191] hover:bg-[#3a3a43]'}`}>
            {tab === 'created' ? `My Campaigns (${myCampaigns.length})` : `Donated To (${donatedTo.length})`}
          </button>
        ))}
      </div>

      <DisplayCampaigns
        title={activeTab === 'created' ? 'My Campaigns' : 'Campaigns I Donated To'}
        isLoading={isLoading}
        campaigns={activeTab === 'created' ? myCampaigns : donatedTo}
      />
    </div>
  );
};

export default Profile;
