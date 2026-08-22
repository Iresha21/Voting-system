// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Decentralized Voting & Governance System
/// @notice Organisers create elections, whitelisted addresses vote once (editable
///         before the deadline), all activity is recorded immutably on-chain, and
///         results tally automatically. Built for DAS5003 Section 3 (Option B).
contract Voting {
    struct Election {
        string title;
        string[] options;
        uint256 startTime;
        uint256 endTime;
        address organiser;
        bool exists;
    }

    uint256 public electionCount;

    mapping(uint256 => Election) private elections;
    mapping(uint256 => mapping(address => bool)) private eligibleVoters;
    mapping(uint256 => mapping(address => bool)) private hasVoted;
    mapping(uint256 => mapping(address => uint256)) private voteChoice;
    mapping(uint256 => mapping(uint256 => uint256)) private tally;

    event ElectionCreated(
        uint256 indexed electionId,
        string title,
        uint256 startTime,
        uint256 endTime,
        address indexed organiser
    );
    event VoterRegistered(uint256 indexed electionId, address indexed voter);
    event VoteCast(uint256 indexed electionId, address indexed voter, uint256 optionIndex, uint256 timestamp);
    event VoteChanged(
        uint256 indexed electionId,
        address indexed voter,
        uint256 oldOptionIndex,
        uint256 newOptionIndex,
        uint256 timestamp
    );

    modifier electionExists(uint256 electionId) {
        require(elections[electionId].exists, "Voting: election does not exist");
        _;
    }

    modifier onlyElectionOrganiser(uint256 electionId) {
        require(
            msg.sender == elections[electionId].organiser,
            "Voting: caller is not this election's organiser"
        );
        _;
    }

    modifier onlyEligible(uint256 electionId) {
        require(eligibleVoters[electionId][msg.sender], "Voting: address not eligible to vote");
        _;
    }

    modifier withinPeriod(uint256 electionId) {
        Election storage e = elections[electionId];
        require(block.timestamp >= e.startTime, "Voting: election has not started");
        require(block.timestamp <= e.endTime, "Voting: election has ended");
        _;
    }

    /// @notice Create a new election. Any address may call this; the caller becomes
    ///         that election's organiser and is the only address that can register
    ///         voters for it. This keeps the system decentralized - there is no single
    ///         admin who gatekeeps who may run an election.
    /// @param title Election title.
    /// @param optionNames Candidate/option names (at least 2 required).
    /// @param durationSeconds How long voting stays open, starting now.
    function createElection(
        string memory title,
        string[] memory optionNames,
        uint256 durationSeconds
    ) external returns (uint256 electionId) {
        require(optionNames.length >= 2, "Voting: need at least 2 options");
        require(durationSeconds > 0, "Voting: duration must be positive");

        electionId = electionCount;
        Election storage e = elections[electionId];
        e.title = title;
        e.options = optionNames;
        e.startTime = block.timestamp;
        e.endTime = block.timestamp + durationSeconds;
        e.organiser = msg.sender;
        e.exists = true;

        electionCount++;

        emit ElectionCreated(electionId, title, e.startTime, e.endTime, msg.sender);
    }

    /// @notice Whitelist an address to vote in a given election. Only that election's
    ///         own organiser (the address that created it) may register voters for it.
    function registerVoter(uint256 electionId, address voter)
        external
        electionExists(electionId)
        onlyElectionOrganiser(electionId)
    {
        eligibleVoters[electionId][voter] = true;
        emit VoterRegistered(electionId, voter);
    }

    /// @notice Cast a first-time vote.
    function castVote(uint256 electionId, uint256 optionIndex)
        external
        electionExists(electionId)
        onlyEligible(electionId)
        withinPeriod(electionId)
    {
        require(!hasVoted[electionId][msg.sender], "Voting: address has already voted, use changeVote");
        require(optionIndex < elections[electionId].options.length, "Voting: invalid option index");

        hasVoted[electionId][msg.sender] = true;
        voteChoice[electionId][msg.sender] = optionIndex;
        tally[electionId][optionIndex] += 1;

        emit VoteCast(electionId, msg.sender, optionIndex, block.timestamp);
    }

    /// @notice Change a previously cast vote, before the election deadline.
    function changeVote(uint256 electionId, uint256 newOptionIndex)
        external
        electionExists(electionId)
        onlyEligible(electionId)
        withinPeriod(electionId)
    {
        require(hasVoted[electionId][msg.sender], "Voting: no existing vote to change");
        require(newOptionIndex < elections[electionId].options.length, "Voting: invalid option index");

        uint256 oldOptionIndex = voteChoice[electionId][msg.sender];
        require(oldOptionIndex != newOptionIndex, "Voting: already voted for this option");

        tally[electionId][oldOptionIndex] -= 1;
        tally[electionId][newOptionIndex] += 1;
        voteChoice[electionId][msg.sender] = newOptionIndex;

        emit VoteChanged(electionId, msg.sender, oldOptionIndex, newOptionIndex, block.timestamp);
    }

    /// @notice Read-only: election metadata.
    function getElection(uint256 electionId)
        external
        view
        electionExists(electionId)
        returns (
            string memory title,
            string[] memory optionNames,
            uint256 startTime,
            uint256 endTime,
            address organiser
        )
    {
        Election storage e = elections[electionId];
        return (e.title, e.options, e.startTime, e.endTime, e.organiser);
    }

    /// @notice Read-only: live or final results, one count per option, in option order.
    function getResults(uint256 electionId)
        external
        view
        electionExists(electionId)
        returns (string[] memory optionNames, uint256[] memory counts)
    {
        Election storage e = elections[electionId];
        uint256 n = e.options.length;
        counts = new uint256[](n);
        for (uint256 i = 0; i < n; i++) {
            counts[i] = tally[electionId][i];
        }
        return (e.options, counts);
    }

    /// @notice Whether an address is whitelisted for an election.
    function isEligible(uint256 electionId, address voter) external view returns (bool) {
        return eligibleVoters[electionId][voter];
    }

    /// @notice Whether an address has already voted in an election.
    function voterHasVoted(uint256 electionId, address voter) external view returns (bool) {
        return hasVoted[electionId][voter];
    }
}
