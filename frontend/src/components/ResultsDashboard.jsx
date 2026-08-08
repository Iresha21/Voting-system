import { useEffect, useState } from "react";

function ResultsCard({ election, contract }) {
  const [counts, setCounts] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [, resultCounts] = await contract.getResults(election.id);
        if (!cancelled) setCounts(resultCounts.map((c) => Number(c)));
      } catch {
        // ignore
      }
    }
    load();
    const interval = setInterval(load, 8000); // light polling for "live" results
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [contract, election.id]);

  const total = counts ? counts.reduce((a, b) => a + b, 0) : 0;

  return (
    <div className="ballot-stub">
      <div className="ballot-header">
        <div>
          <h3 className="ballot-title">{election.title}</h3>
          <div className="ballot-meta">
            #{election.id} · {total} vote{total === 1 ? "" : "s"} cast
          </div>
        </div>
      </div>

      {counts && (
        <div style={{ marginTop: 16 }}>
          {election.options.map((opt, i) => {
            const pct = total > 0 ? Math.round((counts[i] / total) * 100) : 0;
            return (
              <div className="result-row" key={i}>
                <div className="result-label">
                  <span>{opt}</span>
                  <span className="count">
                    {counts[i]} ({pct}%)
                  </span>
                </div>
                <div className="result-track">
                  <div className="result-fill" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ResultsDashboard({ contract, elections }) {
  if (elections.length === 0) {
    return <div className="empty-state">No elections to show results for yet.</div>;
  }

  return (
    <div>
      {elections.map((el) => (
        <ResultsCard key={el.id} election={el} contract={contract} />
      ))}
    </div>
  );
}
