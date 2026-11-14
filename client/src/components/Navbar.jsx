import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ConnectButton } from 'thirdweb/react';
import { createThirdwebClient } from 'thirdweb';
import { sepolia } from 'thirdweb/chains';
import { createWallet, inAppWallet } from 'thirdweb/wallets';

import { useStateContext } from '../context';
import { logo, menu, thirdweb } from '../assets';
import { navlinks } from '../constants';
import usePushNotifications from '../hooks/usePushNotifications';

const client = createThirdwebClient({ clientId: '595d28d6cc301f4dd7c24bf6f5fda355' });

const wallets = [
  createWallet('io.metamask'),
  createWallet('com.coinbase.wallet'),
  createWallet('walletConnect'),
  inAppWallet(),
];

const Navbar = () => {
  const navigate = useNavigate();
  const [isActive, setIsActive] = useState('dashboard');
  const [toggleDrawer, setToggleDrawer] = useState(false);
  const { address, isAdmin } = useStateContext();

  const { isOptedIn, optIn, notifications, loading: pushLoading } = usePushNotifications(address);

  return (
    <div className="flex md:flex-row flex-col-reverse justify-between mb-[35px] gap-6">
      <div className="lg:flex-1" />

      {/* Desktop */}
      <div className="sm:flex hidden flex-row justify-end gap-4 items-center">
        {/* Push notification bell */}
        {address && (
          <div className="relative">
            <button
              onClick={!isOptedIn ? optIn : undefined}
              title={isOptedIn ? `${notifications.length} notifications` : 'Enable notifications'}
              className={`w-[42px] h-[42px] rounded-full flex items-center justify-center transition-colors
                ${isOptedIn ? 'bg-[#1dc071]/20 text-[#1dc071]' : 'bg-[#2c2f32] text-[#808191] hover:bg-[#3a3a43]'}`}
            >
              {pushLoading ? '…' : '🔔'}
            </button>
            {isOptedIn && notifications.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-[#1dc071] text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                {notifications.length > 9 ? '9+' : notifications.length}
              </span>
            )}
          </div>
        )}

        <ConnectButton
          client={client}
          wallets={wallets}
          chain={sepolia}
          theme="dark"
          connectButton={{ label: 'Connect Wallet' }}
        />
        <Link to="/profile" className="relative">
          <div className="w-[52px] h-[52px] rounded-full bg-[#2c2f32] flex justify-center items-center cursor-pointer">
            <img src={thirdweb} alt="user" className="w-[60%] h-[60%] object-contain" />
          </div>
          {isAdmin && (
            <span className="absolute -top-1 -right-1 bg-[#8c6dfd] text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
              ADMIN
            </span>
          )}
        </Link>
      </div>

      {/* Mobile */}
      <div className="sm:hidden flex justify-between items-center relative">
        <div className="w-[40px] h-[40px] rounded-[10px] bg-[#2c2f32] flex justify-center items-center cursor-pointer">
          <img src={logo} alt="logo" className="w-[60%] h-[60%] object-contain" />
        </div>
        <img src={menu} alt="menu" className="w-[34px] h-[34px] object-contain cursor-pointer"
          onClick={() => setToggleDrawer((prev) => !prev)} />

        <div className={`absolute top-[60px] right-0 left-0 bg-[#1c1c24] z-10 shadow-secondary py-4
          ${!toggleDrawer ? '-translate-y-[100vh]' : 'translate-y-0'} transition-all duration-700`}>
          <ul className="mb-4">
            {navlinks.map((link) => (
              <li key={link.name}
                className={`flex p-4 ${isActive === link.name && 'bg-[#3a3a43]'}`}
                onClick={() => { setIsActive(link.name); setToggleDrawer(false); navigate(link.link); }}>
                <img src={link.imgUrl} alt={link.name}
                  className={`w-[24px] h-[24px] object-contain ${isActive === link.name ? 'grayscale-0' : 'grayscale'}`} />
                <p className={`ml-[20px] font-epilogue font-semibold text-[14px] ${isActive === link.name ? 'text-[#1dc071]' : 'text-[#808191]'}`}>
                  {link.name}
                </p>
              </li>
            ))}
          </ul>
          <div className="flex mx-4">
            <ConnectButton client={client} wallets={wallets} chain={sepolia} theme="dark"
              connectButton={{ label: 'Connect' }} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Navbar;

  return (
    <div className="flex md:flex-row flex-col-reverse justify-between mb-[35px] gap-6">
      <div className="lg:flex-1" />

      {/* Desktop */}
      <div className="sm:flex hidden flex-row justify-end gap-4 items-center">
        <ConnectButton
          client={client}
          wallets={wallets}
          chain={sepolia}
          theme="dark"
          connectButton={{ label: 'Connect Wallet' }}
        />
        <Link to="/profile" className="relative">
          <div className="w-[52px] h-[52px] rounded-full bg-[#2c2f32] flex justify-center items-center cursor-pointer">
            <img src={thirdweb} alt="user" className="w-[60%] h-[60%] object-contain" />
          </div>
          {isAdmin && (
            <span className="absolute -top-1 -right-1 bg-[#8c6dfd] text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
              ADMIN
            </span>
          )}
        </Link>
      </div>

      {/* Mobile */}
      <div className="sm:hidden flex justify-between items-center relative">
        <div className="w-[40px] h-[40px] rounded-[10px] bg-[#2c2f32] flex justify-center items-center cursor-pointer">
          <img src={logo} alt="logo" className="w-[60%] h-[60%] object-contain" />
        </div>
        <img src={menu} alt="menu" className="w-[34px] h-[34px] object-contain cursor-pointer"
          onClick={() => setToggleDrawer((prev) => !prev)} />

        <div className={`absolute top-[60px] right-0 left-0 bg-[#1c1c24] z-10 shadow-secondary py-4
          ${!toggleDrawer ? '-translate-y-[100vh]' : 'translate-y-0'} transition-all duration-700`}>
          <ul className="mb-4">
            {navlinks.map((link) => (
              <li key={link.name}
                className={`flex p-4 ${isActive === link.name && 'bg-[#3a3a43]'}`}
                onClick={() => { setIsActive(link.name); setToggleDrawer(false); navigate(link.link); }}>
                <img src={link.imgUrl} alt={link.name}
                  className={`w-[24px] h-[24px] object-contain ${isActive === link.name ? 'grayscale-0' : 'grayscale'}`} />
                <p className={`ml-[20px] font-epilogue font-semibold text-[14px] ${isActive === link.name ? 'text-[#1dc071]' : 'text-[#808191]'}`}>
                  {link.name}
                </p>
              </li>
            ))}
          </ul>
          <div className="flex mx-4">
            <ConnectButton client={client} wallets={wallets} chain={sepolia} theme="dark"
              connectButton={{ label: 'Connect' }} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Navbar;
