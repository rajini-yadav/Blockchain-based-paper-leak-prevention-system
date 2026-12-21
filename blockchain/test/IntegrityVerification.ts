
import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();

describe("Integrity Verification", function () {

    async function setup() {

        const [admin, examiner] =
            await ethers.getSigners();

        const contract =
            await ethers.deployContract("ExamPaper");

        await contract.waitForDeployment();

        await contract.addExaminer(examiner.address);

        const originalHash = ethers.sha256(
            ethers.toUtf8Bytes("Original encrypted paper")
        );

        const modifiedHash = ethers.sha256(
            ethers.toUtf8Bytes("Modified encrypted paper")
        );

        await contract.connect(examiner)
            .submitPaper(originalHash, "original-cid");

        return {
            contract,
            examiner,
            originalHash,
            modifiedHash
        };
    }

    // Test 1: Correct hash
    it("Correct paper hash passes verification",
        async function () {

        const { contract, originalHash } =
            await setup();

        expect(
            await contract.verifyHash(
                1, 1, originalHash
            )
        ).to.equal(true);
    });

    // Test 2: Detect modified content
    it("Modified paper hash fails verification",
        async function () {

        const { contract, modifiedHash } =
            await setup();

        expect(
            await contract.verifyHash(
                1, 1, modifiedHash
            )
        ).to.equal(false);
    });

    // Test 3: Invalid paper ID
    it("Cannot verify a nonexistent paper",
        async function () {

        const { contract, originalHash } =
            await setup();

        await expect(
            contract.verifyHash(
                99, 1, originalHash
            )
        ).to.be.revertedWith(
            "Paper does not exist"
        );
    });

    // Test 4: Invalid version
    it("Cannot verify an incorrect paper version",
        async function () {

        const { contract, originalHash } =
            await setup();

        await expect(
            contract.verifyHash(
                1, 2, originalHash
            )
        ).to.be.revertedWith(
            "Incorrect paper version"
        );
    });

    // Test 5: Verify modified paper
    it("Only the new hash matches after modification",
        async function () {

        const {
            contract,
            examiner,
            originalHash,
            modifiedHash
        } = await setup();

        await contract.connect(examiner)
            .modifyPaper(
                1, 1, modifiedHash, "new-cid"
            );

        expect(
            await contract.verifyHash(
                1, 2, originalHash
            )
        ).to.equal(false);

        expect(
            await contract.verifyHash(
                1, 2, modifiedHash
            )
        ).to.equal(true);
    });

    // Test 6: Reject outdated version
    it("Old paper version cannot be verified as current",
        async function () {

        const {
            contract,
            examiner,
            originalHash,
            modifiedHash
        } = await setup();

        await contract.connect(examiner)
            .modifyPaper(
                1, 1, modifiedHash, "new-cid"
            );

        await expect(
            contract.verifyHash(
                1, 1, originalHash
            )
        ).to.be.revertedWith(
            "Incorrect paper version"
        );
    });

});
