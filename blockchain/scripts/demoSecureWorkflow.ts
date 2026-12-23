import { network } from "hardhat";
import assert from "node:assert/strict";
import { join } from "node:path";

import {
    loadKeys
} from "../../security/src/keyManager.js";

import {
    preparePaper,
    recoverPaper
} from "../../security/src/paperPackage.js";

import {
    uploadToIPFS,
    downloadFromIPFS
} from "../../security/src/ipfs.js";

import {
    validateRelease
} from "../../security/src/releaseGuard.js";

const { ethers } = await network.create();

async function main() {

    const address = process.env.EXAM_PAPER_ADDRESS;

    if (!address || !ethers.isAddress(address)) {
        throw new Error("Invalid contract address");
    }

    if (
        (await ethers.provider.getNetwork()).chainId
        !== 31337n
    ) {
        throw new Error("Use local Hardhat only");
    }

    if (
        await ethers.provider.getCode(address) === "0x"
    ) {
        throw new Error("Contract not deployed");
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

    // Separate read provider without cached responses
    const provider = new ethers.JsonRpcProvider(
        "http://127.0.0.1:8545",
        undefined,
        { cacheTimeout: -1 }
    );

    const readContract = contract.connect(provider);

    try {

        // Load persistent RSA keys
        const directory = join(
            process.env.LOCALAPPDATA!,
            "ExamPaperSecurity"
        );

        const { publicKey, privateKey } = loadKeys(
            directory,
            process.env.RSA_KEY_PASSPHRASE
        );

        const paper = `
            SAMPLE EXAMINATION PAPER

            Subject: Database Management Systems

            Q1. Explain normalization.
            Q2. Explain ACID properties.
            Q3. Explain database transactions.
        `;

        console.log(
            "\n=== INTEGRATED SECURITY WORKFLOW ===\n"
        );

        // STEP 1: Encrypt paper

        const prepared = preparePaper(
            paper,
            publicKey
        );

        console.log("1. Paper encrypted successfully");

        // STEP 2: Upload encrypted package

        const cid = await uploadToIPFS(
            prepared.packageBytes
        );

        console.log("2. Encrypted paper uploaded");
        console.log("CID:", cid);
        console.log("Hash:", prepared.paperHash);

        // STEP 3: Register metadata on blockchain

        const receipt = await (
            await contract.connect(examiner)
                .submitPaper(
                    prepared.paperHash,
                    cid
                )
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
            throw new Error("Submission event missing");
        }

        const paperId = event.args[0];

        const version = 1n;

        console.log("3. Paper registered on blockchain");

        console.log("Paper ID:", paperId.toString());

        const request = {
            paperId,
            version,
            authenticatedAddress: officer.address
        };

        // STEP 4: Reject unapproved paper access

        await assert.rejects(
            validateRelease(
                readContract,
                provider,
                request
            ),
            /Paper not approved/
        );

        console.log("4. Unapproved paper access blocked");

        // STEP 5: Committee approvals

        await (
            await contract.connect(member1)
                .approvePaper(paperId, version)
        ).wait();

        assert.equal(
            await contract.isApproved(paperId),
            false
        );

        await (
            await contract.connect(member2)
                .approvePaper(paperId, version)
        ).wait();

        assert.equal(
            await contract.isApproved(paperId),
            true
        );

        console.log("5. Two committee approvals received");

        // STEP 6: Schedule release

        const block = await provider.getBlock("latest");

        const scheduledTime = block!.timestamp + 120;

        await (
            await contract.connect(admin)
                .scheduleRelease(
                    paperId,
                    version,
                    scheduledTime
                )
        ).wait();

        console.log("6. Paper scheduled");

        // STEP 7: Block early decryption

        await assert.rejects(
            validateRelease(
                readContract,
                provider,
                request
            ),
            /Release time not reached/
        );

        console.log("7. Early decryption blocked");

        // STEP 8: Advance local blockchain time
        // LOCAL DEMONSTRATION ONLY

        await ethers.provider.send(
            "evm_setNextBlockTimestamp",
            [scheduledTime]
        );

        await ethers.provider.send("evm_mine", []);

        // Scheduled time alone is insufficient

        await assert.rejects(
            validateRelease(
                readContract,
                provider,
                request
            ),
            /Paper not officially released/
        );

        console.log(
            "8. Decryption blocked until official release"
        );

        // STEP 9: Official release

        await (
            await contract.connect(officer)
                .releasePaper(paperId, version)
        ).wait();

        console.log("9. Paper officially released");

        // STEP 10: Reject unauthorized wallet

        await assert.rejects(
            validateRelease(
                readContract,
                provider,
                {
                    ...request,
                    authenticatedAddress: member3.address
                }
            ),
            /Unauthorized release officer/
        );

        console.log("10. Unauthorized wallet blocked");

        // STEP 11: Validate authorized officer

        const metadata = await validateRelease(
            readContract,
            provider,
            request
        );

        console.log("11. Release authorization passed");

        // STEP 12: Download using trusted blockchain metadata

        const downloaded = await downloadFromIPFS(
            metadata.cid,
            metadata.paperHash
        );

        console.log("12. IPFS download and hash verified");

        // STEP 13: Record access on blockchain

        await (
            await contract.connect(officer)
                .requestPaperAccess(paperId, version)
        ).wait();

        console.log("13. Access request recorded");

        // STEP 14: Decrypt and verify original paper

        const recovered = recoverPaper(
            downloaded,
            prepared.encryptedKey,
            metadata.paperHash,
            privateKey
        );

        assert.equal(recovered, paper);

        console.log("14. Original paper recovered");

        console.log(
            "\n=== INTEGRATED WORKFLOW COMPLETED ==="
        );

    } finally {
        provider.destroy();
    }
}

main().catch(error => {

    console.error(
        "Integrated workflow failed:",
        error.message
    );

    process.exitCode = 1;
});