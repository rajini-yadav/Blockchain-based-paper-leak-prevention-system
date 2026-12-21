
import { network } from "hardhat";

const { ethers } = await network.create();

async function main() {

    const chain = await ethers.provider.getNetwork();

    if (chain.chainId !== 31337n) {
        throw new Error("Use the local Hardhat network");
    }

    const [
        admin,
        examiner,
        member1,
        member2,
        member3,
        officer
    ] = await ethers.getSigners();

    console.log("Deploying ExamPaper...");

    const contract =
        await ethers.deployContract("ExamPaper");

    await contract.waitForDeployment();

    const contractAddress =
        await contract.getAddress();

    console.log("Contract address:", contractAddress);

    // Register examiner
    await (
        await contract.addExaminer(examiner.address)
    ).wait();

    // Configure committee
    await (
        await contract.configureCommittee([
            member1.address,
            member2.address,
            member3.address
        ])
    ).wait();

    // Register release officer
    await (
        await contract.addReleaseOfficer(
            officer.address
        )
    ).wait();

    console.log("\nDeployment successful!");

    console.log("\nRegistered wallet roles:");

    console.table([
        { role: "Administrator", address: admin.address },
        { role: "Examiner", address: examiner.address },
        { role: "Committee 1", address: member1.address },
        { role: "Committee 2", address: member2.address },
        { role: "Committee 3", address: member3.address },
        { role: "Release Officer", address: officer.address }
    ]);

    console.log("\nContract Address:", contractAddress);
    console.log("Chain ID:", chain.chainId.toString());
    console.log("Committee configured:",
        await contract.committeeConfigured());

    console.log("Examiner authorized:",
        await contract.examiners(examiner.address));

    console.log("Release officer authorized:",
        await contract.releaseOfficers(officer.address));

    console.log("Total papers:",
        (await contract.paperCount()).toString());
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
