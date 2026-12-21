
import { network } from "hardhat";
import { mkdir, writeFile } from "node:fs/promises";

const { ethers } = await network.create();

const address = process.env.EXAM_PAPER_ADDRESS;

if (!address || !ethers.isAddress(address)) {
    throw new Error("Invalid contract address");
}

const chain = await ethers.provider.getNetwork();

if (chain.chainId !== 31337n) {
    throw new Error("Use the local Hardhat network");
}

const code = await ethers.provider.getCode(address);

if (code === "0x") {
    throw new Error("Contract not deployed at this address");
}

const contract = await ethers.getContractAt(
    "ExamPaper",
    address
);

const abi = JSON.parse(
    contract.interface.formatJson()
);

await mkdir("integration", { recursive: true });

await writeFile(
    "integration/ExamPaper.abi.json",
    JSON.stringify(abi, null, 2)
);

console.log("ABI exported successfully!");
console.log("Contract address:", address);
console.log("Administrator:", await contract.admin());
console.log("Committee configured:",
    await contract.committeeConfigured());
console.log("Total papers:",
    (await contract.paperCount()).toString());
