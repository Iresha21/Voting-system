import { useCallback, useEffect, useState } from "react";
import { useWallet } from "./useWallet.js";
import { ConnectWallet } from "./components/ConnectWallet.jsx";
import { CreateElection } from "./components/CreateElection.jsx";
import { RegisterVoter } from "./components/RegisterVoter.jsx";
import { VoteScreen } from "./components/VoteScreen.jsx";
import { ResultsDashboard } from "./components/ResultsDashboard.jsx";

export default function App() {
  const { address, contract, wrongNetwork, connecting, error, connect, switchToSepolia } = useWallet();
  const [tab, setTab] = useState("vote");
  const [elections, setElections] = useState([]);
  const [loadError, setLoadError] = useState(null);

  const loadElections = useCallback(async () => {
    if (!contract) return;
    setLoadError(null);
    try {
      const count = Number(await contract.electionCount());
      const results = [];
      for (let id = 0; id < count; id++) {
        const [title, optionNames, startTime, endTime, organiser] = await contract.getElection(id);
        results.push({ id, title, options: optionNames, startTime, endTime, organiser });
      }
      setElections(results.reverse()); // newest first
    } catch (err) {
      setLoadError(err.shortMessage || err.message || "Could not load elections from the contract.");
    }
  }, [contract]);

  useEffect(() => {
    if (!contract) return;
    loadElections();
  }, [contract, loadElections]);

  // Anyone with a connected wallet can organise — there is no single admin account.
  // "My elections" is just the subset this wallet happens to have created, used to
  // scope the Register Voter dropdown so people don't try to manage elections that
  // aren't theirs (the contract would reject it anyway, but this avoids confusion).
  const myElections = address
    ? elections.filter((el) => el.organiser.toLowerCase() === address.toLowerCase())
    : [];

  return (
    <div className="app">
      <header className="masthead">
        <div>
          <h1>
            <span className="seal-mark">●</span> Ballot
          </h1>
          <div className="tagline">decentralized voting — Sepolia testnet</div>
        </div>
        <ConnectWallet
          address={address}
          wrongNetwork={wrongNetwork}
          connecting={connecting}
          error={error}
          connect={connect}
          switchToSepolia={switchToSepolia}
        />
      </header>

      {!address && (
        <div className="empty-state">Connect your wallet to view and take part in elections.</div>
      )}

      {address && !wrongNetwork && (
        <>
          <nav className="tabs">
            <button className={`tab ${tab === "vote" ? "active" : ""}`} onClick={() => setTab("vote")}>
              Vote
            </button>
            <button className={`tab ${tab === "results" ? "active" : ""}`} onClick={() => setTab("results")}>
              Results
            </button>
            <button
              className={`tab ${tab === "organise" ? "active" : ""}`}
              onClick={() => setTab("organise")}
            >
              Organise
            </button>
          </nav>

          {loadError && <div className="network-warning">{loadError}</div>}

          {tab === "vote" && (
            <VoteScreen contract={contract} address={address} elections={elections} onVoted={loadElections} />
          )}

          {tab === "results" && <ResultsDashboard contract={contract} elections={elections} />}

          {tab === "organise" && (
            <>
              <CreateElection contract={contract} onCreated={loadElections} />
              <RegisterVoter contract={contract} elections={myElections} />
            </>
          )}
        </>
      )}

      <div className="footer-note">DAS5003 — Blockchain Fundamentals — Section 3</div>
    </div>
  );
}
