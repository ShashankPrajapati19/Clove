const { ethers } = require("hardhat");

async function main() {
  const IdentityRegistry = await ethers.getContractFactory("IdentityRegistry");

  const identity = await IdentityRegistry.deploy();

  await identity.deployed();

  console.log("IdentityRegistry deployed to:", identity.address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});