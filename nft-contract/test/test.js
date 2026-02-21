const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("GenerativeNFT", function () {
  it("Should deploy and mint an NFT", async function () {
    const [owner] = await ethers.getSigners();
    const GenerativeNFT = await ethers.getContractFactory("GenerativeNFT");
    const name = "GenerativeNFT";
    const symbol = "GNFT";
    const maxSupply = 1000;
    const royaltyBps = 500;
    const contract = await GenerativeNFT.deploy(owner.address, name, symbol, maxSupply, royaltyBps, owner.address);
    await contract.waitForDeployment();

    await contract.mintNFT(owner.address, "ipfs://sample-metadata.json");

    expect(await contract.tokenURI(0)).to.equal("ipfs://sample-metadata.json");
  });
});
