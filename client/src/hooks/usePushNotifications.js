import { useState, useEffect } from 'react';
import * as PushAPI from '@pushprotocol/restapi';
import { ethers } from 'ethers';

/**
 * Push Protocol notification hook.
 *
 * Usage:
 *   const { notifications, isOptedIn, optIn, sendNotification } = usePushNotifications(address);
 *
 * CHANNEL_ADDRESS: deploy your own Push channel at https://app.push.org/channel/create
 * and replace the placeholder below with your channel address.
 */

const CHANNEL_ADDRESS = 'eip155:11155111:0x0000000000000000000000000000000000000000'; // replace with your channel
const CHAIN_ID = 11155111; // Sepolia

const usePushNotifications = (address) => {
  const [notifications, setNotifications] = useState([]);
  const [isOptedIn, setIsOptedIn] = useState(false);
  const [loading, setLoading] = useState(false);

  // Check if user has subscribed to the channel
  useEffect(() => {
    if (!address) return;

    PushAPI.user
      .getSubscriptions({ user: `eip155:${CHAIN_ID}:${address}`, env: 'staging' })
      .then((subs) => {
        const subscribed = subs?.some(
          (s) => s.channel?.toLowerCase() === CHANNEL_ADDRESS.split(':')[2]?.toLowerCase()
        );
        setIsOptedIn(!!subscribed);
      })
      .catch(() => {});
  }, [address]);

  // Fetch notifications for user
  useEffect(() => {
    if (!address) return;

    PushAPI.user
      .getFeeds({
        user: `eip155:${CHAIN_ID}:${address}`,
        env: 'staging',
        spam: false,
      })
      .then(setNotifications)
      .catch(() => {});
  }, [address]);

  // Opt in to channel
  const optIn = async () => {
    if (!address || !window.ethereum) return;
    setLoading(true);
    try {
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const signer = provider.getSigner();

      await PushAPI.channels.subscribe({
        signer,
        channelAddress: CHANNEL_ADDRESS,
        userAddress: `eip155:${CHAIN_ID}:${address}`,
        env: 'staging',
        onSuccess: () => setIsOptedIn(true),
      });
    } catch (err) {
      console.error('Push opt-in failed:', err);
    } finally {
      setLoading(false);
    }
  };

  // Send a notification (called from app logic, e.g. after donation)
  const sendNotification = async ({ signer, recipientAddress, title, body, campaignUrl }) => {
    try {
      await PushAPI.payloads.sendNotification({
        signer,
        type: 3, // targeted
        identityType: 2,
        notification: { title, body },
        payload: {
          title,
          body,
          cta: campaignUrl || '',
          img: '',
        },
        recipients: `eip155:${CHAIN_ID}:${recipientAddress}`,
        channel: CHANNEL_ADDRESS,
        env: 'staging',
      });
    } catch (err) {
      console.error('Push notification send failed:', err);
    }
  };

  return { notifications, isOptedIn, optIn, sendNotification, loading };
};

export default usePushNotifications;
