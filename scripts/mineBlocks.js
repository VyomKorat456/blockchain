const { ethers } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();

  console.log("⛏️ Mining some blocks to fix block tag issues...");

  // Mine 10 blocks to ensure we have enough blocks
  for (let i = 0; i < 10; i++) {
    await deployer.sendTransaction({
      to: deployer.address,
      value: 1
    });
  }

  const currentBlock = await ethers.provider.getBlockNumber();
  console.log(`✅ Mined blocks. Current block number: ${currentBlock}`);

  console.log("🎉 Block mining complete!");
  console.log("🚀 You can now use the lottery system without block tag errors.");
}

main().catch((error) => {
  console.error("❌ Block mining failed:", error.message);
  process.exitCode = 1;
});
