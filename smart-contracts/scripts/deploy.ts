import { ethers } from "hardhat";

async function main() {
  const FileRegistry = await ethers.getContractFactory("FileRegistry");
  const registry = await FileRegistry.deploy();
  await registry.waitForDeployment();

  const address = await registry.getAddress();
  console.log("FileRegistry deployed to:", address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});





