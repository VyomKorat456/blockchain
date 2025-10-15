import Web3 from 'web3'

// Connect to MetaMask for Hardhat local network connection
const web3 = new Web3(window.ethereum)

// Set default block to 'latest' to avoid block tag issues
web3.eth.defaultBlock = 'latest'

export default web3
