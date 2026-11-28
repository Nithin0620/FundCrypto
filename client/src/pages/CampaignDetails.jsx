import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Helmet } from 'react-helmet';
import {
  AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';

import { useStateContext } from '../context';
import CountBox from '../components/CountBox';
import CustomButton from '../components/CustomButton';
import Loader from '../components/Loader';
import ConfirmModal from '../components/ConfirmModal';
import { calculateBarPercentage, daysLeft } from '../utils';
import { profile } from '../assets';
import useENS from '../hooks/useENS';

const MIN_DONATION = 0.001;
const EXPLORER = 'https://sepolia.etherscan.io/tx/';

const CampaignDetails = () => {
  const { state: navState } = useLocation();
  const { id } = useParams();
  const navigate = useNavigate();

  const {
    donate, getDonations, contract, address,
    isAdmin, removeCampaign,
    withdrawFunds, claimRefund, getContribution,
    postUpdate, getUpdates, cancelCampaign,
    getCampaigns,
  } = useStateContext();

  const [campaign, setCampaign] = useState(navState || null);
  const [isLoading, setIsLoading] = useState(false);
  const [amount, setAmount] = useState('');
  const [myContribution, setMyContribution] = useState('0');
  const [updates, setUpdates] = useState([]);
  const [updateMsg, setUpdateMsg] = useState('');
  const [activeTab, setActiveTab] = useState('story');
  const [confirmAction, setConfirmAction] = useState(null);

  const { display: creatorDisplay } = useENS(campaign?.owner);

  // ── Build analytics data from donators list ───────────────────────────────
  const buildAnalytics = (donatorList) => {
    // Cumulative donations over time (using index as proxy since we have no timestamps from donators)
    const cumulative = donatorList.reduce((acc, item, i) => {
      const prev = acc[i - 1]?.cumulative || 0;
      acc.push({ name: `#${i + 1}`, amount: parseFloat(item.donation), cumulative: prev + parseFloat(item.donation) });
      return acc;
    }, []);

    // Top donors
    const sorted = [...donatorList]
      .sort((a, b) => parseFloat(b.donation) - parseFloat(a.donation))
      .slice(0, 5)
      .map((d) => ({ name: `${d.donator.slice(0, 6)}…`, amount: parseFloat(d.donation) }));

    return { cumulative, topDonors: sorted };
  };

  useEffect(() => {
    if (!navState && id !== undefined) {
      const all = getCampaigns();
      const found = all[parseInt(id)];
      if (found) setCampaign(found);
    }
  }, [id, navState, getCampaigns]);

  useEffect(() => {
    if (campaign && address) {
      getContribution(campaign.pId, address).then(setMyContribution).catch(() => {});
    }
  }, [campaign, address, getContribution]);

  useEffect(() => {
    if (campaign) {
      getUpdates(campaign.pId).then(setUpdates).catch(() => {});
    }
  }, [campaign, getUpdates]);

  const { donations: donators, error } = getDonations(campaign ? campaign.pId : 0, contract);
  useEffect(() => { if (error) console.error(error); }, [error]);

  if (!campaign) {
    return (
      <div className="w-full flex justify-center items-center min-h-[400px]">
        <p className="font-epilogue font-semibold text-[18px] text-white">
          Campaign not found.{' '}
          <span className="text-[#1dc071] cursor-pointer" onClick={() => navigate('/')}>Go home</span>
        </p>
      </div>
    );
  }

  const remainingDays = daysLeft(campaign.deadline);
  const isCampaignEnded = remainingDays <= 0;
  const isOwner = address && address.toLowerCase() === campaign.owner.toLowerCase();
  const goalMet = parseFloat(campaign.amountCollected) >= parseFloat(campaign.target);
  const canWithdraw = isOwner && isCampaignEnded && goalMet && !campaign.withdrawn;
  const canRefund = (isCampaignEnded || campaign.isRemoved || campaign.isCancelled)
    && (!goalMet || campaign.isRemoved || campaign.isCancelled)
    && parseFloat(myContribution) > 0;

  const txLink = (hash) => (
    <a href={`${EXPLORER}${hash}`} target="_blank" rel="noreferrer" className="underline text-[#1dc071]">
      View on Etherscan ↗
    </a>
  );

  const handleShare = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url);
    toast.success('Campaign link copied!');
  };

  const twitterShare = () => {
    const url = encodeURIComponent(window.location.href);
    const text = encodeURIComponent(`Support "${campaign.title}" on FundCrypto — goal: ${campaign.target} ETH`);
    window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, '_blank');
  };

  const handleRemove = async () => {
    setIsLoading(true);
    try {
      await removeCampaign(campaign.pId);
      toast.success('Campaign removed.');
      navigate('/');
    } catch (err) { toast.error(err.message || 'Failed to remove'); }
    finally { setIsLoading(false); }
  };

  const handleCancel = async () => {
    setIsLoading(true);
    try {
      await cancelCampaign(campaign.pId);
      toast.success('Campaign cancelled. Donors can now claim refunds.');
      navigate('/');
    } catch (err) { toast.error(err.message || 'Failed to cancel'); }
    finally { setIsLoading(false); }
  };

  const confirmConfigs = {
    cancel: {
      title: 'Cancel campaign?',
      message: 'Donors will be able to claim refunds after cancellation.',
      confirmText: 'Cancel Campaign',
      danger: true,
      onConfirm: async () => { setConfirmAction(null); await handleCancel(); },
    },
    remove: {
      title: 'Remove campaign?',
      message: 'This will remove the campaign from active listings. This cannot be undone.',
      confirmText: 'Remove Campaign',
      danger: true,
      onConfirm: async () => { setConfirmAction(null); await handleRemove(); },
    },
  };

  const handleWithdraw = async () => {
    setIsLoading(true);
    try {
      const result = await withdrawFunds(campaign.pId);
      toast.success(() => <span>Withdrawn! {result?.transactionHash && txLink(result.transactionHash)}</span>);
    } catch (err) { toast.error(err.message || 'Withdrawal failed'); }
    finally { setIsLoading(false); }
  };

  const handleRefund = async () => {
    setIsLoading(true);
    try {
      const result = await claimRefund(campaign.pId);
      toast.success(() => <span>Refund of {myContribution} ETH claimed! {result?.transactionHash && txLink(result.transactionHash)}</span>);
      setMyContribution('0');
    } catch (err) { toast.error(err.message || 'Refund failed'); }
    finally { setIsLoading(false); }
  };

  const handleDonate = async () => {
    if (!address) { toast.error('Please connect your wallet first'); return; }
    if (!amount || parseFloat(amount) < MIN_DONATION) {
      toast.error(`Minimum donation is ${MIN_DONATION} ETH`); return;
    }
    if (isCampaignEnded) { toast.error('This campaign has ended'); return; }
    setIsLoading(true);
    try {
      const result = await donate(campaign.pId, amount);
      toast.success(() => (
        <span>
          Donation successful! 🎉{' '}
          {result?.transactionHash && txLink(result.transactionHash)}
        </span>
      ), { duration: 6000 });
      setAmount('');
    } catch (err) {
      if (err.message?.includes('user rejected')) toast.error('Transaction cancelled');
      else if (err.message?.includes('insufficient funds')) toast.error('Insufficient funds in wallet');
      else toast.error(err.message || 'Donation failed');
    } finally { setIsLoading(false); }
  };

  const handlePostUpdate = async () => {
    if (!updateMsg.trim()) { toast.error('Update message cannot be empty'); return; }
    setIsLoading(true);
    try {
      await postUpdate(campaign.pId, updateMsg.trim());
      const fresh = await getUpdates(campaign.pId);
      setUpdates(fresh);
      setUpdateMsg('');
      toast.success('Update posted!');
    } catch (err) { toast.error(err.message || 'Failed to post update'); }
    finally { setIsLoading(false); }
  };

  return (
    <div>
      {isLoading && <Loader />}

      <Helmet>
        <title>{campaign.title} | FundCrypto</title>
        <meta name="description" content={campaign.description?.slice(0, 160)} />
        <meta property="og:title" content={campaign.title} />
        <meta property="og:description" content={campaign.description?.slice(0, 160)} />
        <meta property="og:image" content={campaign.image} />
        <meta property="og:url" content={window.location.href} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={campaign.title} />
        <meta name="twitter:description" content={campaign.description?.slice(0, 160)} />
        <meta name="twitter:image" content={campaign.image} />
      </Helmet>
      {isLoading && <Loader />}
      <ConfirmModal
        open={!!confirmAction}
        {...(confirmAction ? confirmConfigs[confirmAction] : {})}
        onCancel={() => setConfirmAction(null)}
      />

      {campaign.isCancelled && (
        <div className="w-full mb-6 py-3 px-5 bg-red-900/40 border border-red-600 rounded-[10px]">
          <p className="font-epilogue font-semibold text-[14px] text-red-400">
            ⚠ This campaign has been cancelled. Donors can claim refunds.
          </p>
        </div>
      )}

      <div className="w-full flex md:flex-row flex-col mt-10 gap-[30px]">
        <div className="flex-1 flex-col">
          <img src={campaign.image} alt="campaign" className="w-full h-[410px] object-cover rounded-xl" />
          <div className="relative w-full h-[5px] bg-[#3a3a43] mt-2">
            <div className="absolute h-full bg-[#4acd8d]"
              style={{ width: `${calculateBarPercentage(campaign.target, campaign.amountCollected)}%`, maxWidth: '100%' }} />
          </div>
        </div>
        <div className="flex md:w-[150px] w-full flex-wrap justify-between gap-[30px]">
          <CountBox title="Days Left" value={remainingDays > 0 ? remainingDays : 0} />
          <CountBox title={`Raised of ${campaign.target}`} value={campaign.amountCollected} />
          <CountBox title="Total Backers" value={donators.length} />
        </div>
      </div>

      <div className="mt-[60px] flex lg:flex-row flex-col gap-5">
        <div className="flex-[2] flex flex-col gap-[40px]">

          <div>
            <h4 className="font-epilogue font-semibold text-[18px] text-white uppercase">Creator</h4>
            <div className="mt-[20px] flex flex-row items-center flex-wrap gap-[14px]">
              <div className="w-[52px] h-[52px] flex items-center justify-center rounded-full bg-[#2c2f32]">
                <img src={profile} alt="user" className="w-[60%] h-[60%] object-contain" />
              </div>
              <div>
                <h4 className="font-epilogue font-semibold text-[14px] text-white break-all">{creatorDisplay}</h4>
                <p className="mt-[4px] font-epilogue font-normal text-[12px] text-[#808191]">Campaign Creator</p>
              </div>
            </div>
            {campaign.category && (
              <span className="mt-3 inline-block px-3 py-1 bg-[#2c2f32] text-[#808191] text-[12px] font-epilogue rounded-full">
                {campaign.category}
              </span>
            )}
            <div className="mt-4 flex gap-3 flex-wrap">
              {isOwner && !campaign.isCancelled && !isCampaignEnded && (
                <CustomButton btnType="button" title="Cancel Campaign" styles="bg-orange-600" handleClick={() => setConfirmAction('cancel')} />
              )}
              {isAdmin && (
                <CustomButton btnType="button" title="Remove (Admin)" styles="bg-red-600" handleClick={() => setConfirmAction('remove')} />
              )}
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 flex-wrap">
            {['story', 'updates', 'stats'].map((tab) => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={`px-4 py-1.5 rounded-full font-epilogue text-[13px] font-medium capitalize transition-colors
                  ${activeTab === tab ? 'bg-[#1dc071] text-white' : 'bg-[#2c2f32] text-[#808191] hover:bg-[#3a3a43]'}`}>
                {tab}
              </button>
            ))}
          </div>

          {/* Story tab */}
          {activeTab === 'story' && (
            <div>
              <h4 className="font-epilogue font-semibold text-[18px] text-white uppercase">Story</h4>
              <p className="mt-[20px] font-epilogue font-normal text-[16px] text-[#808191] leading-[26px] text-justify">{campaign.description}</p>
            </div>
          )}

          {/* Updates tab */}
          {activeTab === 'updates' && (
          <div>
            <h4 className="font-epilogue font-semibold text-[18px] text-white uppercase">Updates</h4>
            {updates.length > 0 ? (
              <div className="mt-[20px] flex flex-col gap-4 border-l-2 border-[#3a3a43] pl-5">
                {updates.map((u, i) => (
                  <div key={i} className="relative">
                    <div className="absolute -left-[29px] top-1 w-3 h-3 rounded-full bg-[#1dc071]" />
                    <p className="font-epilogue text-[12px] text-[#4b5264] mb-1">
                      {new Date(u.timestamp * 1000).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                    </p>
                    <p className="font-epilogue text-[14px] text-[#808191]">{u.message}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-[20px] font-epilogue text-[14px] text-[#808191]">No updates yet.</p>
            )}
            {isOwner && (
              <div className="mt-6 flex flex-col gap-3">
                <textarea rows={3} placeholder="Post an update for your backers..."
                  value={updateMsg} onChange={(e) => setUpdateMsg(e.target.value)}
                  className="w-full py-3 px-4 outline-none border border-[#3a3a43] bg-[#1c1c24] font-epilogue text-white text-[14px] rounded-[10px] placeholder:text-[#4b5264] resize-none" />
                <CustomButton btnType="button" title="Post Update" styles="bg-[#1dc071] self-start" handleClick={handlePostUpdate} />
              </div>
            )}
          </div>
          )}

          {/* Stats tab */}
          {activeTab === 'stats' && (() => {
            const { cumulative, topDonors } = buildAnalytics(donators);
            return (
              <div className="flex flex-col gap-8">
                <div>
                  <h4 className="font-epilogue font-semibold text-[16px] text-white mb-4">Cumulative Donations (ETH)</h4>
                  {cumulative.length > 0 ? (
                    <ResponsiveContainer width="100%" height={200}>
                      <AreaChart data={cumulative}>
                        <defs>
                          <linearGradient id="green" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#1dc071" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#1dc071" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#3a3a43" />
                        <XAxis dataKey="name" tick={{ fill: '#808191', fontSize: 11 }} />
                        <YAxis tick={{ fill: '#808191', fontSize: 11 }} />
                        <Tooltip contentStyle={{ background: '#1c1c24', border: '1px solid #3a3a43', color: '#fff' }} />
                        <Area type="monotone" dataKey="cumulative" stroke="#1dc071" fill="url(#green)" strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="font-epilogue text-[14px] text-[#808191]">No donation data yet.</p>
                  )}
                </div>

                <div>
                  <h4 className="font-epilogue font-semibold text-[16px] text-white mb-4">Top Donors (ETH)</h4>
                  {topDonors.length > 0 ? (
                    <ResponsiveContainer width="100%" height={180}>
                      <BarChart data={topDonors}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#3a3a43" />
                        <XAxis dataKey="name" tick={{ fill: '#808191', fontSize: 11 }} />
                        <YAxis tick={{ fill: '#808191', fontSize: 11 }} />
                        <Tooltip contentStyle={{ background: '#1c1c24', border: '1px solid #3a3a43', color: '#fff' }} />
                        <Bar dataKey="amount" fill="#8c6dfd" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="font-epilogue text-[14px] text-[#808191]">No donation data yet.</p>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Donators */}
          <div>
            <h4 className="font-epilogue font-semibold text-[18px] text-white uppercase">Donators</h4>
            <div className="mt-[20px] flex flex-col gap-4">
              {donators.length > 0 ? donators.map((item, index) => (
                <div key={`${item.donator}-${index}`} className="flex justify-between items-center gap-4">
                  <p className="font-epilogue font-normal text-[16px] text-[#b2b3bd] leading-[26px] break-all">{index + 1}. {item.donator}</p>
                  <p className="font-epilogue font-normal text-[16px] text-[#808191] leading-[26px]">{item.donation} ETH</p>
                </div>
              )) : (
                <p className="font-epilogue font-normal text-[16px] text-[#808191]">No donators yet. Be the first one!</p>
              )}
            </div>
          </div>
        </div>

        <div className="flex-1 flex flex-col gap-4">
          <div>
            <h4 className="font-epilogue font-semibold text-[18px] text-white uppercase">Fund</h4>
            <div className="mt-[20px] flex flex-col p-4 bg-[#1c1c24] rounded-[10px]">
              <p className="font-epilogue font-medium text-[20px] leading-[30px] text-center text-[#808191]">Fund the campaign</p>
              {isCampaignEnded || campaign.isCancelled ? (
                <div className="mt-[30px] w-full py-[20px] px-[15px] bg-[#3a3a43] rounded-[10px] text-center">
                  <p className="font-epilogue font-semibold text-[16px] text-[#808191]">
                    {campaign.isCancelled ? 'Campaign cancelled' : 'Campaign ended'}
                  </p>
                </div>
              ) : (
                <div className="mt-[30px]">
                  <input type="number" placeholder={`ETH ${MIN_DONATION} minimum`}
                    step="0.001" min={MIN_DONATION}
                    className="w-full py-[10px] sm:px-[20px] px-[15px] outline-none border-[1px] border-[#3a3a43] bg-transparent font-epilogue text-white text-[18px] leading-[30px] placeholder:text-[#4b5264] rounded-[10px]"
                    value={amount} onChange={(e) => setAmount(e.target.value)} />
                  <p className="mt-1 font-epilogue text-[11px] text-[#4b5264]">Minimum donation: {MIN_DONATION} ETH</p>
                  <div className="my-[20px] p-4 bg-[#13131a] rounded-[10px]">
                    <h4 className="font-epilogue font-semibold text-[14px] leading-[22px] text-white">Back it because you believe in it.</h4>
                    <p className="mt-[20px] font-epilogue font-normal leading-[22px] text-[#808191]">Support the project for no reward, just because it speaks to you.</p>
                  </div>
                  <CustomButton btnType="button" title={!address ? 'Connect Wallet' : 'Fund Campaign'}
                    styles={`w-full ${!address ? 'bg-[#8c6dfd]' : 'bg-[#1dc071]'}`}
                    handleClick={!address ? () => toast.error('Please connect your wallet') : handleDonate} />
                </div>
              )}
            </div>
          </div>

          {canWithdraw && (
            <div className="p-4 bg-[#1c1c24] rounded-[10px]">
              <h4 className="font-epilogue font-semibold text-[16px] text-white mb-2">Withdraw Funds</h4>
              <p className="font-epilogue text-[13px] text-[#808191] mb-4">Goal reached. Withdraw your {campaign.amountCollected} ETH.</p>
              <CustomButton btnType="button" title="Withdraw Funds" styles="w-full bg-[#1dc071]" handleClick={handleWithdraw} />
            </div>
          )}

          {canRefund && (
            <div className="p-4 bg-[#1c1c24] rounded-[10px]">
              <h4 className="font-epilogue font-semibold text-[16px] text-white mb-2">Claim Refund</h4>
              <p className="font-epilogue text-[13px] text-[#808191] mb-4">Campaign did not meet its goal. Reclaim your {myContribution} ETH.</p>
              <CustomButton btnType="button" title={`Claim ${myContribution} ETH`} styles="w-full bg-[#8c6dfd]" handleClick={handleRefund} />
            </div>
          )}

          {/* Share */}
          <div className="p-4 bg-[#1c1c24] rounded-[10px]">
            <h4 className="font-epilogue font-semibold text-[16px] text-white mb-3">Share this Campaign</h4>
            <div className="flex gap-3">
              <button onClick={handleShare}
                className="flex-1 py-2 px-3 bg-[#2c2f32] hover:bg-[#3a3a43] rounded-[8px] font-epilogue text-[13px] text-[#808191] transition-colors">
                🔗 Copy Link
              </button>
              <button onClick={twitterShare}
                className="flex-1 py-2 px-3 bg-[#1da1f2]/20 hover:bg-[#1da1f2]/30 rounded-[8px] font-epilogue text-[13px] text-[#1da1f2] transition-colors">
                𝕏 Tweet
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CampaignDetails;
