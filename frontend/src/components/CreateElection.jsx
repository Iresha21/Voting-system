import { useState } from "react";

export function CreateElection({ contract, onCreated }) {
  const [title, setTitle] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [durationHours, setDurationHours] = useState("24");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState(null);

  function updateOption(index, value) {
    const next = [...options];
    next[index] = value;
    setOptions(next);
  }

  function addOption() {
    if (options.length >= 8) return;
    setOptions([...options, ""]);
  }

  function removeOption(index) {
    if (options.length <= 2) return;
    setOptions(options.filter((_, i) => i !== index));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus(null);

    const cleanOptions = options.map((o) => o.trim()).filter(Boolean);
    if (!title.trim()) {
      setStatus({ type: "error", text: "Give the election a title." });
      return;
    }
    if (cleanOptions.length < 2) {
      setStatus({ type: "error", text: "Add at least two non-empty options." });
      return;
    }
    const hours = Number(durationHours);
    if (!hours || hours <= 0) {
      setStatus({ type: "error", text: "Duration must be a positive number of hours." });
      return;
    }

    setSubmitting(true);
    try {
      const durationSeconds = Math.floor(hours * 3600);
      const tx = await contract.createElection(title.trim(), cleanOptions, durationSeconds);
      setStatus({ type: "success", text: "Transaction sent — waiting for confirmation…" });
      await tx.wait();
      setStatus({ type: "success", text: "Election created and recorded on-chain." });
      setTitle("");
      setOptions(["", ""]);
      setDurationHours("24");
      onCreated?.();
    } catch (err) {
      setStatus({ type: "error", text: err.shortMessage || err.message || "Transaction failed." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="panel">
      <h2>
        Create Election <span className="eyebrow">open to everyone</span>
      </h2>
      <form onSubmit={handleSubmit}>
        <label htmlFor="title">Title</label>
        <input
          id="title"
          type="text"
          placeholder="e.g. Class Representative 2026"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <label>Options</label>
        {options.map((opt, i) => (
          <div className="option-row" key={i}>
            <input
              type="text"
              placeholder={`Option ${i + 1}`}
              value={opt}
              onChange={(e) => updateOption(i, e.target.value)}
            />
            {options.length > 2 && (
              <button type="button" className="btn-secondary" onClick={() => removeOption(i)}>
                Remove
              </button>
            )}
          </div>
        ))}
        {options.length < 8 && (
          <button type="button" className="btn-secondary" onClick={addOption} style={{ marginTop: 10 }}>
            + Add option
          </button>
        )}

        <label htmlFor="duration">Voting window (hours)</label>
        <input
          id="duration"
          type="number"
          min="1"
          value={durationHours}
          onChange={(e) => setDurationHours(e.target.value)}
        />

        <div className="form-actions">
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? "Submitting…" : "Create Election"}
          </button>
          {status && (
            <span className={`status-msg ${status.type}`}>{status.text}</span>
          )}
        </div>
      </form>
      <p className="small-note">
        Any connected wallet can create an election and becomes its organiser. After creating one,
        register eligible voter addresses under Register Voter below before they can cast a vote —
        only you, as this election's organiser, can register voters for it.
      </p>
    </div>
  );
}
