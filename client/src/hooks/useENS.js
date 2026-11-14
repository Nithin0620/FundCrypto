import { useState, useEffect } from 'react';
import { ethers } from 'ethers';

/**
 * Resolves an Ethereum address to its ENS name.
 * Falls back to a truncated address if no ENS name is found.
 */
const useENS = (address) => {
  const [ensName, setEnsName] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!address) return;

    setLoading(true);
    const provider = new ethers.providers.JsonRpcProvider(
      'https://eth-mainnet.g.alchemy.com/v2/demo'
    );

    provider.lookupAddress(address)
      .then((name) => setEnsName(name))
      .catch(() => setEnsName(null))
      .finally(() => setLoading(false));
  }, [address]);

  const display = ensName
    ? ensName
    : address
    ? `${address.slice(0, 6)}...${address.slice(-4)}`
    : '';

  return { ensName, display, loading };
};

export default useENS;
