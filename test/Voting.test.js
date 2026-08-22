const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

describe("Voting", function () {
  let voting, owner, alice, bob, carol, outsider;

  beforeEach(async function () {
    [owner, alice, bob, carol, outsider] = await ethers.getSigners();
    const Voting = await ethers.getContractFactory("Voting");
    voting = await Voting.deploy();
    await voting.waitForDeployment();
  });

  async function createSampleElection(durationSeconds = 3600) {
    const tx = await voting.createElection("Best Language", ["Solidity", "Rust", "Python"], durationSeconds);
    await tx.wait();
    return 0; // first electionId
  }

  describe("Election creation", function () {
    it("lets ANY address create an election, not just a single admin", async function () {
      // alice, who deployed nothing and owns nothing special, can still create one
      await expect(voting.connect(alice).createElection("Test", ["A", "B"], 3600))
        .to.emit(voting, "ElectionCreated");
      expect(await voting.electionCount()).to.equal(1);
    });

    it("sets the caller as that election's organiser", async function () {
      await voting.connect(bob).createElection("Test", ["A", "B"], 3600);
      const [, , , , organiser] = await voting.getElection(0);
      expect(organiser).to.equal(bob.address);
    });

    it("lets different addresses each run their own independent election", async function () {
      await voting.connect(alice).createElection("Alice's Election", ["A", "B"], 3600);
      await voting.connect(bob).createElection("Bob's Election", ["X", "Y"], 3600);
      expect(await voting.electionCount()).to.equal(2);
      const [titleA] = await voting.getElection(0);
      const [titleB] = await voting.getElection(1);
      expect(titleA).to.equal("Alice's Election");
      expect(titleB).to.equal("Bob's Election");
    });

    it("rejects fewer than 2 options", async function () {
      await expect(
        voting.createElection("Test", ["OnlyOne"], 3600)
      ).to.be.revertedWith("Voting: need at least 2 options");
    });
  });

  describe("Voter registration & eligibility", function () {
    it("lets the election's own organiser register voters", async function () {
      await voting.connect(alice).createElection("Test", ["A", "B"], 3600);
      await expect(voting.connect(alice).registerVoter(0, bob.address))
        .to.emit(voting, "VoterRegistered")
        .withArgs(0, bob.address);
    });

    it("blocks a DIFFERENT address (not this election's organiser) from registering voters", async function () {
      await voting.connect(alice).createElection("Test", ["A", "B"], 3600);
      // bob did not create this election, so bob must not be able to add voters to it
      await expect(
        voting.connect(bob).registerVoter(0, carol.address)
      ).to.be.revertedWith("Voting: caller is not this election's organiser");
    });

    it("blocks votes from unregistered addresses", async function () {
      const electionId = await createSampleElection();
      await expect(
        voting.connect(outsider).castVote(electionId, 0)
      ).to.be.revertedWith("Voting: address not eligible to vote");
    });
  });

  describe("Casting votes", function () {
    let electionId;

    beforeEach(async function () {
      electionId = await createSampleElection();
      await voting.registerVoter(electionId, alice.address);
      await voting.registerVoter(electionId, bob.address);
    });

    it("records a first vote and updates the tally", async function () {
      await expect(voting.connect(alice).castVote(electionId, 0))
        .to.emit(voting, "VoteCast")
        .withArgs(electionId, alice.address, 0, anyValue());

      const [, counts] = await voting.getResults(electionId);
      expect(counts[0]).to.equal(1);
    });

    it("rejects a duplicate vote via castVote", async function () {
      await voting.connect(alice).castVote(electionId, 0);
      await expect(
        voting.connect(alice).castVote(electionId, 1)
      ).to.be.revertedWith("Voting: address has already voted, use changeVote");
    });

    it("rejects an out-of-range option index", async function () {
      await expect(
        voting.connect(alice).castVote(electionId, 99)
      ).to.be.revertedWith("Voting: invalid option index");
    });
  });

  describe("Changing votes", function () {
    let electionId;

    beforeEach(async function () {
      electionId = await createSampleElection();
      await voting.registerVoter(electionId, alice.address);
      await voting.registerVoter(electionId, bob.address);
      await voting.connect(alice).castVote(electionId, 0); // votes Solidity
    });

    it("moves the tally from the old option to the new one", async function () {
      await voting.connect(alice).changeVote(electionId, 1); // switches to Rust
      const [, counts] = await voting.getResults(electionId);
      expect(counts[0]).to.equal(0);
      expect(counts[1]).to.equal(1);
    });

    it("rejects changeVote if the address never voted", async function () {
      await expect(
        voting.connect(bob).changeVote(electionId, 1)
      ).to.be.revertedWith("Voting: no existing vote to change");
    });

    it("rejects changing to the same option", async function () {
      await expect(
        voting.connect(alice).changeVote(electionId, 0)
      ).to.be.revertedWith("Voting: already voted for this option");
    });
  });

  describe("Voting window", function () {
    it("rejects votes cast after the deadline", async function () {
      const electionId = await createSampleElection(60); // 60 second window
      await voting.registerVoter(electionId, alice.address);

      await time.increase(61);

      await expect(
        voting.connect(alice).castVote(electionId, 0)
      ).to.be.revertedWith("Voting: election has ended");
    });
  });

  describe("Results", function () {
    it("tallies multiple voters correctly", async function () {
      const electionId = await createSampleElection();
      await voting.registerVoter(electionId, alice.address);
      await voting.registerVoter(electionId, bob.address);
      await voting.registerVoter(electionId, carol.address);

      await voting.connect(alice).castVote(electionId, 0);
      await voting.connect(bob).castVote(electionId, 0);
      await voting.connect(carol).castVote(electionId, 2);

      const [options, counts] = await voting.getResults(electionId);
      expect(options[0]).to.equal("Solidity");
      expect(counts[0]).to.equal(2);
      expect(counts[2]).to.equal(1);
    });
  });
});

// Small helper since chai-matchers' anyValue isn't imported by default in all toolbox versions
function anyValue() {
  return (x) => true;
}
