import { useEffect, useState } from "react";

function formatDeadline(endTime) {
  const date = new Date(Number(endTime) * 1000);
  return date.toLocaleString();
}

function isOpen(startTime, endTime) {
  const now = Math.floor(Date.now() / 1000);
  return now >= Number(startTime) && now <= Number(endTime);
}

function BallotCard({ election, contract, address, onVoted }) {
  const [selected, setSelected] = useState(null);
  const [eligible, setEligible] = useState(false);
  const [voted, setVoted] = useState(false);
  const [currentChoice, setCurrentChoice] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState(null);
  const open = isOpen(election.startTime, election.endTime);

  useEffect(() => {
    let cancelled = false;
    async function loadVoterState() {
      try {
        const [isElig, hasVoted] = await Promise.all([
          contract.isEligible(election.id, address),
          contract.voterHasVoted(election.id, address)
        ]);
        if (cancelled) return;
        setEligible(isElig);
        setVoted(hasVoted);
        if (hasVoted) {
          // We don't have a direct getter for the voter's own choice besides
          // events, so re-derive it by checking each option isn't exposed —
          // instead we just let them re-select before changing.
          setCurrentChoice("cast");
        }
      } catch {
        // ignore — leave defaults
      }
    }
    loadVoterState();
    return () => {
      cancelled = true;
    };
  }, [contract, election.id, address]);

  async function handleVote() {
    if (selected === null) {
      setStatus({ type: "error", text: "Choose an option first." });
      return;
    }
    setSubmitting(true);
    setStatus(null);
    try {
      const tx = voted
        ? await contract.changeVote(election.id, selected)
        : await contract.castVote(election.id, selected);
      setStatus({ type: "success", text: "Sent — waiting for confirmation…" });
      await tx.wait();
      setStatus({ type: "success", text: voted ? "Vote changed." : "Vote cast." });
      setVoted(true);
      setCurrentChoice("cast");
      onVoted?.();
    } catch (err) {
      setStatus({ type: "error", text: err.shortMessage || err.message || "Transaction failed." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="ballot-stub">
      <div className="ballot-header">
        <div>
          <h3 className="ballot-title">{election.title}</h3>
          <div className="ballot-meta">
            #{election.id} · closes {formatDeadline(election.endTime)}
          </div>
        </div>
        <span className={`status-pill ${open ? "open" : "closed"}`}>{open ? "Open" : "Closed"}</span>
      </div>

      {!eligible && (
        <p className="small-note">
          This address is not registered to vote in this election. Ask the organiser to register your
          wallet address.
        </p>
      )}

      {eligible && (
        <>
          <div className="option-list">
            {election.options.map((opt, i) => (
              <label key={i} className={`option-choice ${selected === i ? "selected" : ""}`}>
                <input
                  type="radio"
                  name={`election-${election.id}`}
                  checked={selected === i}
                  onChange={() => setSelected(i)}
                  disabled={!open}
                />
                {opt}
              </label>
            ))}
          </div>

          {voted && <div className="your-vote-tag">You've already voted in this election.</div>}

          <div className="form-actions">
            <button className="btn-primary" onClick={handleVote} disabled={!open || submitting}>
              {submitting ? "Submitting…" : voted ? "Change Vote" : "Cast Vote"}
            </button>
            {status && <span className={`status-msg ${status.type}`}>{status.text}</span>}
          </div>
        </>
      )}
    </div>
  );
}

export function VoteScreen({ contract, address, elections, onVoted }) {
  if (elections.length === 0) {
    return <div className="empty-state">No elections yet. Ask an organiser to create one.</div>;
  }

  return (
    <div>
      {elections.map((el) => (
        <BallotCard key={el.id} election={el} contract={contract} address={address} onVoted={onVoted} />
      ))}
    </div>
  );
}
