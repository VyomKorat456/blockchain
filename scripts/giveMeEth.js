const { ethers } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();

  // Give ETH to multiple test accounts
  const accounts = [
    "0xd2Fd4581271e2360360f937d5c6438f44c9", // User's account from screenshot
    "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266", // Admin account
    "0x70997970C51812dc3A010C7d01b50e0d17dc79C8", // Account 2
    "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC", // Account 3
  ];

  console.log("Sending 10 ETH to test accounts...");

  for (let i = 0; i < accounts.length; i++) {
    try {
      await deployer.sendTransaction({
        to: accounts[i],
        value: ethers.parseEther("10.0")
      });
      console.log(`✅ Sent 10 ETH to ${accounts[i].slice(0, 6)}...${accounts[i].slice(-4)}`);
    } catch (error) {
      console.log(`❌ Failed to send ETH to ${accounts[i]}:`, error.message);
    }
  }

  console.log("\n🎉 Test ETH distributed successfully!");
  console.log("You can now interact with the lottery contract.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
