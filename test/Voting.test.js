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
    it("lets the owner create an election", async function () {
      await expect(voting.createElection("Test", ["A", "B"], 3600))
        .to.emit(voting, "ElectionCreated");
      expect(await voting.electionCount()).to.equal(1);
    });

    it("rejects creation from a non-owner", async function () {
      await expect(
        voting.connect(alice).createElection("Test", ["A", "B"], 3600)
      ).to.be.revertedWith("Voting: caller is not the owner");
    });

    it("rejects fewer than 2 options", async function () {
      await expect(
        voting.createElection("Test", ["OnlyOne"], 3600)
      ).to.be.revertedWith("Voting: need at least 2 options");
    });
  });

  describe("Voter registration & eligibility", function () {
    it("only the owner can register voters", async function () {
      const electionId = await createSampleElection();
      await expect(
        voting.connect(alice).registerVoter(electionId, bob.address)
      ).to.be.revertedWith("Voting: caller is not the owner");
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
