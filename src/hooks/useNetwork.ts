import { useState, useEffect } from 'react';
import NetInfo from '@react-native-community/netinfo';
import SyncService from '../services/SyncService';
import { Alert } from 'react-native';

export function useNetwork() {
  const [isConnected, setIsConnected] = useState<boolean | null>(true);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      const wasOffline = isConnected === false;
      const isNowOnline = state.isConnected && state.isInternetReachable;
      
      setIsConnected(state.isConnected);

      if (wasOffline && isNowOnline) {
        // We just came back online!
        handleSync();
      }
    });

    return () => unsubscribe();
  }, [isConnected]);

  const handleSync = async () => {
    setIsSyncing(true);
    await SyncService.processQueue((msg) => {
      // You could use a toast library here. For now, we'll just log or use a simple alert/callback
      console.log('Sync progress:', msg);
    });
    setIsSyncing(false);
  };

  return { isConnected, isSyncing, handleSync };
}
