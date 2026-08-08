const hre = require("hardhat");

async function main() {
  const Voting = await hre.ethers.getContractFactory("Voting");
  const voting = await Voting.deploy();
  await voting.waitForDeployment();

  const address = await voting.getAddress();
  console.log("Voting contract deployed to:", address);
  console.log("Record this address — your frontend and report both need it.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
