import { useState } from "react";

export function RegisterVoter({ contract, elections }) {
  const [electionId, setElectionId] = useState("");
  const [voterAddress, setVoterAddress] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus(null);

    if (electionId === "") {
      setStatus({ type: "error", text: "Pick an election." });
      return;
    }
    if (!voterAddress.trim().startsWith("0x") || voterAddress.trim().length !== 42) {
      setStatus({ type: "error", text: "Enter a valid 0x wallet address." });
      return;
    }

    setSubmitting(true);
    try {
      const tx = await contract.registerVoter(Number(electionId), voterAddress.trim());
      setStatus({ type: "success", text: "Sent — waiting for confirmation…" });
      await tx.wait();
      setStatus({ type: "success", text: "Voter registered." });
      setVoterAddress("");
    } catch (err) {
      setStatus({ type: "error", text: err.shortMessage || err.message || "Transaction failed." });
    } finally {
      setSubmitting(false);
    }
  }

  if (elections.length === 0) {
    return (
      <div className="panel">
        <h2>
          Register Voter <span className="eyebrow">your elections only</span>
        </h2>
        <p className="small-note">
          You haven't created any elections yet — create one above first. Only the wallet that
          created an election can register voters for it; there is no single admin account.
        </p>
      </div>
    );
  }

  return (
    <div className="panel">
      <h2>
        Register Voter <span className="eyebrow">your elections only</span>
      </h2>
      <form onSubmit={handleSubmit}>
        <label htmlFor="election-select">Election</label>
        <select
          id="election-select"
          value={electionId}
          onChange={(e) => setElectionId(e.target.value)}
          style={{
            width: "100%",
            background: "var(--ink)",
            border: "1px solid var(--line)",
            color: "var(--paper)",
            borderRadius: 6,
            padding: "10px 12px",
            fontFamily: "var(--font-body)",
            fontSize: 14
          }}
        >
          <option value="">Select an election…</option>
          {elections.map((el) => (
            <option key={el.id} value={el.id}>
              #{el.id} — {el.title}
            </option>
          ))}
        </select>

        <label htmlFor="voter-address">Voter wallet address</label>
        <input
          id="voter-address"
          type="text"
          placeholder="0x..."
          value={voterAddress}
          onChange={(e) => setVoterAddress(e.target.value)}
        />

        <div className="form-actions">
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? "Submitting…" : "Register Voter"}
          </button>
          {status && <span className={`status-msg ${status.type}`}>{status.text}</span>}
        </div>
      </form>
      <p className="small-note">
        Only elections your connected wallet created are listed here — anyone can create an
        election, but only its own creator can register voters for it.
      </p>
    </div>
  );
}
