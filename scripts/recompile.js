const { ethers } = require("hardhat");

async function main() {
  console.log("🔄 Forcing recompilation of contracts...");

  // This will force Hardhat to recompile all contracts
  await ethers.getContractFactory("Lottery");

  console.log("✅ Contracts recompiled successfully!");
  console.log("🚀 You can now deploy with: npx hardhat run scripts/deploy.js --network localhost");
}

main().catch((error) => {
  console.error("❌ Recompilation failed:", error.message);
  process.exitCode = 1;
});
