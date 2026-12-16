import {createContext,useContext,useState,useCallback,useEffect,useRef} from "react";
import {api} from "./api.mjs";
const Context=createContext(null);
export function WalletProvider({children}){
 const [state,setState]=useState(null),[error,setError]=useState("");
 const serial=useRef(0);
 const refresh=useCallback(async()=>{
   const n=++serial.current;
   try{const wallet=await api("wallet");if(n===serial.current){setState(wallet);setError("");}return wallet;}
   catch(e){if(n===serial.current){setState(null);setError(e.message);}throw e;}
 },[]);
 const applyBalance=useCallback(balance=>{++serial.current;setState(s=>s?{...s,balance}:s);},[]);
 useEffect(()=>{refresh().catch(()=>{});const timer=setInterval(()=>refresh().catch(()=>{}),30000);return()=>{clearInterval(timer);++serial.current;};},[refresh]);
 return <Context.Provider value={{profile:state?{gold_coins:state.balance}:null,controls:state?.controls,ledger:state?.ledger||[],reconciled:state?.reconciled,activity:state?.activity,refresh,applyBalance,error,loading:!state&&!error}}>{children}</Context.Provider>;
}
export function useWallet(){const c=useContext(Context);if(!c)throw new Error("Wallet provider missing");return c;}
