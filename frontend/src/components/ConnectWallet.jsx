export function ConnectWallet({ address, wrongNetwork, connecting, error, connect, switchToSepolia }) {
  if (!address) {
    return (
      <div className="wallet-box">
        <button className="btn-primary" onClick={connect} disabled={connecting}>
          {connecting ? "Connecting…" : "Connect Wallet"}
        </button>
        {error && <div className="network-warning">{error}</div>}
      </div>
    );
  }

  return (
    <div className="wallet-box">
      <span className="address-chip">
        {address.slice(0, 6)}…{address.slice(-4)}
      </span>
      {wrongNetwork && (
        <div className="network-warning">
          Wrong network — this app needs Sepolia.{" "}
          <button className="btn-secondary" onClick={switchToSepolia} style={{ marginLeft: 8, padding: "4px 10px" }}>
            Switch network
          </button>
        </div>
      )}
      {error && <div className="network-warning">{error}</div>}
    </div>
  );
}
