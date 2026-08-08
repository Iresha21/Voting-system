// PASTE YOUR DEPLOYED CONTRACT ADDRESS BELOW (the 0x... string printed by
// `npm run deploy:sepolia`). Everything else in this file can stay as-is —
// the ABI matches contracts/Voting.sol exactly.

export const CONTRACT_ADDRESS = "0x3197e6F22c02262D7d3057D09d635db3fbEe6a69";

export const CONTRACT_ABI = [
  "function owner() view returns (address)",
  "function electionCount() view returns (uint256)",
  "function createElection(string title, string[] optionNames, uint256 durationSeconds) returns (uint256 electionId)",
  "function registerVoter(uint256 electionId, address voter)",
  "function castVote(uint256 electionId, uint256 optionIndex)",
  "function changeVote(uint256 electionId, uint256 newOptionIndex)",
  "function getElection(uint256 electionId) view returns (string title, string[] optionNames, uint256 startTime, uint256 endTime, address organiser)",
  "function getResults(uint256 electionId) view returns (string[] optionNames, uint256[] counts)",
  "function isEligible(uint256 electionId, address voter) view returns (bool)",
  "function voterHasVoted(uint256 electionId, address voter) view returns (bool)",
  "event ElectionCreated(uint256 indexed electionId, string title, uint256 startTime, uint256 endTime, address indexed organiser)",
  "event VoterRegistered(uint256 indexed electionId, address indexed voter)",
  "event VoteCast(uint256 indexed electionId, address indexed voter, uint256 optionIndex, uint256 timestamp)",
  "event VoteChanged(uint256 indexed electionId, address indexed voter, uint256 oldOptionIndex, uint256 newOptionIndex, uint256 timestamp)"
];
