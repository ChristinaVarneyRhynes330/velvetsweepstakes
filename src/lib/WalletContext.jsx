import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { getWallet } from "@/lib/server-fns";

const WalletContext = createContext(null);

export function WalletProvider({ children }) {
  const [profile, setProfile] = useState(null);
  const [ledger, setLedger] = useState([]);
  const [dailyBonus, setDailyBonus] = useState(null);
  const [controls, setControls] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const data = await getWallet();
    setProfile(data.profile);
    setLedger(data.ledger || []);
    setDailyBonus(data.dailyBonus);
    setControls(data.controls || null);
    return data;
  }, []);

  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    refresh()
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [refresh]);

  const applyBalance = useCallback((balance) => {
    setProfile((current) => (current ? { ...current, gold_coins: balance } : current));
  }, []);

  return (
    <WalletContext.Provider
      value={{ profile, ledger, dailyBonus, controls, loading, refresh, applyBalance }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (!context) throw new Error("useWallet must be used inside WalletProvider");
  return context;
}