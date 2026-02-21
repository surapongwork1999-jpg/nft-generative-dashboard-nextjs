require("dotenv").config();
const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying contracts with the account:", deployer.address);

  const nftName = process.env.NFT_NAME || "GenerativeNFT";
  const nftSymbol = process.env.NFT_SYMBOL || "GNFT";
  const maxSupply = Number(process.env.NFT_MAX_SUPPLY || 1000);
  const royaltyBps = Number(process.env.ROYALTY_BPS || 500);
  const royaltyReceiver = process.env.ROYALTY_RECEIVER || deployer.address;
  const paymentReceiver = process.env.PAYMENT_RECEIVER || deployer.address;
  const baseUri = process.env.ERC1155_BASE_URI || "ipfs://";

  if (!Number.isFinite(maxSupply) || maxSupply <= 0) {
    throw new Error("Invalid NFT_MAX_SUPPLY. It must be a positive number.");
  }
  if (!Number.isFinite(royaltyBps) || royaltyBps < 0 || royaltyBps > 10000) {
    throw new Error("Invalid ROYALTY_BPS. It must be between 0 and 10000.");
  }

  // Deploy ERC-721 GenerativeNFT
  const GenerativeNFT = await hre.ethers.getContractFactory("GenerativeNFT");
  const generative = await GenerativeNFT.deploy(
    deployer.address,
    nftName,
    nftSymbol,
    maxSupply,
    royaltyBps,
    royaltyReceiver,
    paymentReceiver
  );

  console.log("ERC-721 Tx Hash:", generative.deploymentTransaction().hash);
  await generative.waitForDeployment();
  const erc721Address = await generative.getAddress();
  console.log("ERC-721 deployed to:", erc721Address);

  // Deploy ERC-1155 CollectionNFT
  const CollectionNFT = await hre.ethers.getContractFactory("CollectionNFT");
  const collection = await CollectionNFT.deploy(
    deployer.address,
    baseUri,
    royaltyBps,
    royaltyReceiver,
    paymentReceiver
  );

  console.log("ERC-1155 Tx Hash:", collection.deploymentTransaction().hash);
  await collection.waitForDeployment();
  const erc1155Address = await collection.getAddress();
  console.log("ERC-1155 deployed to:", erc1155Address);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
