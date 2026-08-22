# Decentralized Voting DApp — Design Doc (Step 1)

## 1. Confirmed requirements (Option B)

| # | Requirement | Where it's enforced |
|---|---|---|
| 1 | Authorized users create elections | Open to any address — the caller of `createElection` automatically becomes that election's organiser. There is no single admin account; every wallet is an "authorized user" as required by the brief |
| 1b | Only that election's organiser manages it | `onlyElectionOrganiser` modifier on `registerVoter`, checked against the specific election's stored `organiser` field, not a global owner |
| 2 | Verified addresses vote | `onlyEligible` modifier, whitelist mapping |
| 3 | No duplicate voting | `hasVoted` mapping, checked in `castVote` |
| 4 | Voters can change vote before deadline | `changeVote`, guarded by `withinPeriod` |
| 5 | Immutable, auditable on-chain record | events + append-only storage, never deleted |
| 6 | Automatic result tallying | running `tally` mapping updated on every vote |
| 7 | Transparency / auditability | public view functions (`getResults`, `getElection`) |
| 8 | Smart contracts manage all logic | no off-chain vote counting or eligibility checks |

## 2. Data model

```solidity
struct Election {
    string title;
    string[] options;
    uint256 startTime;
    uint256 endTime;
    address organiser;
    bool exists;
}

// electionId => Election
mapping(uint256 => Election) elections;

// electionId => voter => eligible
mapping(uint256 => mapping(address => bool)) eligibleVoters;

// electionId => voter => hasVoted
mapping(uint256 => mapping(address => bool)) hasVoted;

// electionId => voter => chosen option index
mapping(uint256 => mapping(address => uint256)) voteChoice;

// electionId => option index => vote count
mapping(uint256 => mapping(uint256 => uint256)) tally;
```

**Why this shape:** nested mappings keyed by `electionId` let one contract host many elections. Vote counts live in `tally` so results are a single view-function call, not a loop over every voter (loops over unbounded voter lists are a gas trap — flagged in the briefing's build tips).

## 3. Events (the audit trail)

- `ElectionCreated(electionId, title, startTime, endTime, organiser)`
- `VoterRegistered(electionId, voter)`
- `VoteCast(electionId, voter, optionIndex, timestamp)`
- `VoteChanged(electionId, voter, oldOptionIndex, newOptionIndex, timestamp)`

Nothing is ever deleted — history is reconstructed entirely from these events plus current state, which is what "immutable, auditable" means in practice.

## 4. Core functions

| Function | Access | Purpose |
|---|---|---|
| `createElection(title, options, durationSeconds)` | owner only | opens a new election |
| `registerVoter(electionId, voter)` | owner only | whitelists an address |
| `castVote(electionId, optionIndex)` | eligible, not yet voted, within period | records first vote |
| `changeVote(electionId, newOptionIndex)` | eligible, already voted, within period | adjusts tally |
| `getResults(electionId)` | anyone (view) | returns `options[]` + counts |
| `getElection(electionId)` | anyone (view) | returns metadata |

## 5. UI screens (wireframe-level)

1. **Connect Wallet** — MetaMask connect button, shows active address.
2. **Organiser dashboard** — create election form (title, options, duration); list of elections you created.
3. **Voter view** — list of active elections you're eligible for → select option → cast/change vote → confirmation.
4. **Results view** — bar chart / table of live tallies per election, works for closed elections too.

## 6. Team roles (from the briefing — roles overlap on purpose)

| Role | Owns |
|---|---|
| Smart Contract Lead | `Voting.sol`, tests, gas review |
| Frontend & Web3 Lead | React UI, wallet connect, ethers.js calls |
| Integration & QA Lead | deployment, dashboards, test suite pass, report |

Assign these to your three members — but everyone should touch contracts *and* integration, since your individual reflection needs to show your own specific contribution.

## 7. Next step

Step 2: environment setup (Hardhat + MetaMask + Sepolia + Git) — scaffolded below.
