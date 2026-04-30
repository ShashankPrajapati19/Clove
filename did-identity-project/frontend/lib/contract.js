import { ethers } from "ethers";
import { connectWallet } from "./web3";

const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  
const abi = [
{
  "inputs":[{"internalType":"address","name":"user","type":"address"}],
  "name":"getIdentity",
  "outputs":[
    {"internalType":"string","name":"","type":"string"},
    {"internalType":"uint256","name":"","type":"uint256"}
  ],
  "stateMutability":"view",
  "type":"function"
},
{
  "inputs":[{"internalType":"address","name":"","type":"address"}],
  "name":"identities",
  "outputs":[
    {"internalType":"string","name":"ipfsHash","type":"string"},
    {"internalType":"uint256","name":"timestamp","type":"uint256"}
  ],
  "stateMutability":"view",
  "type":"function"
},
{
  "inputs":[{"internalType":"string","name":"_ipfsHash","type":"string"}],
  "name":"registerIdentity",
  "outputs":[],
  "stateMutability":"nonpayable",
  "type":"function"
}
];

export async function getContract() {
  const res = await connectWallet();
  if (!res || !res.signer) return null;

  const { signer } = res;

  return new ethers.Contract(contractAddress, abi, signer);
}

function extractIpfsHash(result) {
  if (!result) return "";
  if (typeof result === "string") return result;
  if (Array.isArray(result)) {
    const first = result[0];
    return typeof first === "string" ? first : "";
  }
  if (typeof result === "object" && "ipfsHash" in result && typeof result.ipfsHash === "string") {
    return result.ipfsHash;
  }
  return "";
}

export async function fetchIdentityHash(contract, userAddress) {
  if (!contract || !userAddress) return "";

  const calls = [
    async () => contract.getIdentity(userAddress),
    async () => contract.identities(userAddress),
  ];

  for (const call of calls) {
    try {
      const result = await call();
      const hash = extractIpfsHash(result);
      if (hash) return hash;
    } catch {
      // Fallback to next supported read method.
    }
  }

  return "";
}