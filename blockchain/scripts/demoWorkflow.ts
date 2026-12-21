
import { network } from "hardhat";

const { ethers } = await network.create();

async function main() {

    const address = process.env.EXAM_PAPER_ADDRESS;

    if (!address || !ethers.isAddress(address)) {
        throw new Error("Invalid contract address");
    }

    const chain = await ethers.provider.getNetwork();

    if (chain.chainId !== 31337n) {
        throw new Error("Use local Hardhat network only");
    }

    if (await ethers.provider.getCode(address) === "0x") {
        throw new Error("Contract is not deployed");
    }

    const [
        admin,
        examiner,
        member1,
        member2,
        member3,
        officer
    ] = await ethers.getSigners();

    const contract = await ethers.getContractAt(
        "ExamPaper",
        address
    );

    console.log("\n=== EXAM PAPER WORKFLOW ===\n");

    // STEP 1: Submit sample question paper metadata

    const sample = "Sample encrypted question paper";

    const hash = ethers.sha256(
        ethers.toUtf8Bytes(sample)
    );

    const cid = "demo-encrypted-paper-cid";

    const receipt = await (
        await contract.connect(examiner)
            .submitPaper(hash, cid)
    ).wait();

    const event = receipt!.logs
        .map(log => {
            try {
                return contract.interface.parseLog(log);
            } catch {
                return null;
            }
        })
        .find(log => log?.name === "PaperSubmitted");

    if (!event) {
        throw new Error("Submission event not found");
    }

    const paperId = event.args[0];
    const version = 1;

    console.log("1. Paper submitted successfully");
    console.log("Paper ID:", paperId.toString());
    console.log("Paper hash:", hash);

    // STEP 2: First approval

    await (
        await contract.connect(member1)
            .approvePaper(paperId, version)
    ).wait();

    console.log("\n2. First approval received");

    console.log("Approval count:",
        (await contract.approvalCount(paperId))
            .toString());

    console.log("Approved:",
        await contract.isApproved(paperId));

    // STEP 3: Second approval

    await (
        await contract.connect(member2)
            .approvePaper(paperId, version)
    ).wait();

    console.log("\n3. Second approval received");

    console.log("Approved:",
        await contract.isApproved(paperId));

    // STEP 4: Schedule release

    const block = await ethers.provider.getBlock(
        "latest"
    );

    const scheduledTime = block!.timestamp + 120;

    await (
        await contract.connect(admin)
            .scheduleRelease(
                paperId,
                version,
                scheduledTime
            )
    ).wait();

    console.log("\n4. Paper scheduled");

    console.log("Release time:",
        new Date(scheduledTime * 1000)
            .toISOString());

    // STEP 5: Attempt early release

    try {
        await contract.connect(officer)
            .releasePaper.staticCall(
                paperId, version
            );

        throw new Error(
            "Security test failed: early release allowed"
        );

    } catch (error) {

        if (!String(error).includes(
            "Release time not reached"
        )) {
            throw error;
        }

        console.log("\n5. Early release blocked");
    }

    // STEP 6: Advance local blockchain time
    // Demonstration only

    await ethers.provider.send(
        "evm_setNextBlockTimestamp",
        [scheduledTime]
    );

    // STEP 7: Official release

    await (
        await contract.connect(officer)
            .releasePaper(paperId, version)
    ).wait();

    console.log("\n6. Scheduled release successful");

    console.log("Released:",
        await contract.released(paperId));

    // STEP 8: Verify integrity

    const verified = await contract.verifyHash(
        paperId, version, hash
    );

    const modifiedHash = ethers.sha256(
        ethers.toUtf8Bytes("Tampered paper")
    );

    const tamperedVerified =
        await contract.verifyHash(
            paperId, version, modifiedHash
        );

    console.log("\n7. Integrity verification");

    console.log("Original hash verified:", verified);

    console.log("Tampered hash verified:",
        tamperedVerified);

    if (!verified || tamperedVerified) {
        throw new Error("Integrity test failed");
    }

    // STEP 9: Request access

    await (
        await contract.connect(officer)
            .requestPaperAccess(paperId, version)
    ).wait();

    console.log("\n8. Access request recorded");

    // STEP 10: Retrieve audit events

    const events = await contract.queryFilter(
        contract.filters.PaperAccessRequested(
            paperId
        )
    );

    if (events.length === 0) {
        throw new Error("Access event missing");
    }

    console.log("\n9. Audit records:",
        events.length);

    console.log("\n=== WORKFLOW COMPLETED ===");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
