import React from 'react';
import { useStateContext } from '../context';
import CustomButton from './CustomButton';

const ProtectedRoute = ({ children }) => {
  const { address, connectMetamask } = useStateContext();

  if (!address) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[400px] gap-6">
        <div className="w-[72px] h-[72px] rounded-full bg-[#2c2f32] flex justify-center items-center">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-[40px] h-[40px] text-[#808191]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </div>
        <div className="text-center">
          <h2 className="font-epilogue font-bold text-[20px] text-white mb-2">Wallet not connected</h2>
          <p className="font-epilogue font-normal text-[14px] text-[#808191]">
            Connect your wallet to access this page.
          </p>
        </div>
        <CustomButton
          btnType="button"
          title="Connect Wallet"
          styles="bg-[#8c6dfd] min-w-[180px]"
          handleClick={connectMetamask}
        />
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
