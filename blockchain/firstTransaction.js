import { ethers } from "ethers";

const provider = new ethers.JsonRpcProvider(
    "http://127.0.0.1:8545"
);

const sender = await provider.getSigner(0);
const receiver = await provider.getSigner(1);

const transaction = await sender.sendTransaction({
    to: await receiver.getAddress(),
    value: ethers.parseEther("1")
});

const receipt = await transaction.wait();

console.log("Transaction successful!");
console.log("Transaction hash:", transaction.hash);
console.log("Block number:", receipt.blockNumber);

console.log(
    "Sender balance:",
    ethers.formatEther(
        await provider.getBalance(await sender.getAddress())
    )
);

console.log(
    "Receiver balance:",
    ethers.formatEther(
        await provider.getBalance(await receiver.getAddress())
    )
);