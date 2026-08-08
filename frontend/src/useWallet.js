import { useState, useCallback, useEffect } from "react";
import { BrowserProvider, Contract } from "ethers";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "./contract.js";

const SEPOLIA_CHAIN_ID = "0xaa36a7"; // 11155111 in hex

export function useWallet() {
  const [address, setAddress] = useState(null);
  const [contract, setContract] = useState(null);
  const [wrongNetwork, setWrongNetwork] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState(null);

  const connect = useCallback(async () => {
    setError(null);
    if (!window.ethereum) {
      setError("MetaMask not found. Install the MetaMask browser extension first.");
      return;
    }
    setConnecting(true);
    try {
      const provider = new BrowserProvider(window.ethereum);
      const accounts = await provider.send("eth_requestAccounts", []);
      const network = await provider.getNetwork();

      if (network.chainId !== 11155111n) {
        setWrongNetwork(true);
        setAddress(accounts[0]);
        setConnecting(false);
        return;
      }
      setWrongNetwork(false);

      const signer = await provider.getSigner();
      const votingContract = new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

      setAddress(accounts[0]);
      setContract(votingContract);
    } catch (err) {
      setError(err.shortMessage || err.message || "Failed to connect wallet.");
    } finally {
      setConnecting(false);
    }
  }, []);

  const switchToSepolia = useCallback(async () => {
    if (!window.ethereum) return;
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: SEPOLIA_CHAIN_ID }]
      });
      await connect();
    } catch (err) {
      setError(err.shortMessage || err.message || "Could not switch network.");
    }
  }, [connect]);

  useEffect(() => {
    if (!window.ethereum) return;
    const handleAccountsChanged = () => connect();
    const handleChainChanged = () => connect();
    window.ethereum.on?.("accountsChanged", handleAccountsChanged);
    window.ethereum.on?.("chainChanged", handleChainChanged);
    return () => {
      window.ethereum.removeListener?.("accountsChanged", handleAccountsChanged);
      window.ethereum.removeListener?.("chainChanged", handleChainChanged);
    };
  }, [connect]);

  return { address, contract, wrongNetwork, connecting, error, connect, switchToSepolia };
}
