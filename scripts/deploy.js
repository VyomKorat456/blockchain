async function main() {
  const [deployer] = await ethers.getSigners()
  console.log('Deploying with account:', deployer.address)

  const Lottery = await ethers.getContractFactory('Lottery')
  const lottery = await Lottery.deploy()
  await lottery.deployed()

  console.log('Lottery deployed to:', lottery.address)

  // write deployed address for frontend
  const fs = require('fs')
  const path = require('path')
  const out = { address: lottery.address }
  const targetPath = path.join(__dirname, '..', 'src', 'deployedAddress.json')
  fs.writeFileSync(targetPath, JSON.stringify(out, null, 2))
  console.log('Wrote deployed address to', targetPath)
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
