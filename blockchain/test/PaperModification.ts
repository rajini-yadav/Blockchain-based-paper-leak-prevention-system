
import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();

describe("Paper Modification", function () {

    async function setup() {

        const [
            admin,
            examiner,
            otherExaminer,
            member1,
            member2,
            member3
        ] = await ethers.getSigners();

        const contract =
            await ethers.deployContract("ExamPaper");

        await contract.waitForDeployment();

        await contract.addExaminer(examiner.address);

        await contract.addExaminer(
            otherExaminer.address
        );

        await contract.configureCommittee([
            member1.address,
            member2.address,
            member3.address
        ]);

        const originalHash = ethers.sha256(
            ethers.toUtf8Bytes("Original encrypted paper")
        );

        const newHash = ethers.sha256(
            ethers.toUtf8Bytes("Modified encrypted paper")
        );

        await contract.connect(examiner)
            .submitPaper(originalHash, "original-cid");

        return {
            contract,
            admin,
            examiner,
            otherExaminer,
            member1,
            member2,
            member3,
            originalHash,
            newHash
        };
    }

    // Test 1: Initial paper version
    it("New paper starts at version 1", async function () {

        const { contract } = await setup();

        const paper = await contract.getPaper(1);

        expect(paper.version).to.equal(1n);
    });

    // Test 2: Modify paper
    it("Original examiner can modify the paper", async function () {

        const { contract, examiner, newHash } =
            await setup();

        await expect(
            contract.connect(examiner)
                .modifyPaper(1, 1, newHash, "new-cid")
        ).to.emit(contract, "PaperModified")
         .withArgs(1n, 2n, newHash, "new-cid");

        const paper = await contract.getPaper(1);

        expect(paper.version).to.equal(2n);
        expect(paper.paperHash).to.equal(newHash);
        expect(paper.ipfsCID).to.equal("new-cid");
        expect(paper.paperId).to.equal(1n);
    });

    // Test 3: Unauthorized modification
    it("Another examiner cannot modify the paper", async function () {

        const { contract, otherExaminer, newHash } =
            await setup();

        await expect(
            contract.connect(otherExaminer)
                .modifyPaper(1, 1, newHash, "new-cid")
        ).to.be.revertedWith(
            "Only original examiner allowed"
        );
    });

    // Test 4: Reset previous approvals
    it("Modification resets previous approvals", async function () {

        const {
            contract,
            examiner,
            member1,
            member2,
            newHash
        } = await setup();

        await contract.connect(member1)
            .approvePaper(1, 1);

        await contract.connect(member2)
            .approvePaper(1, 1);

        expect(await contract.isApproved(1))
            .to.equal(true);

        await contract.connect(examiner)
            .modifyPaper(1, 1, newHash, "new-cid");

        expect(await contract.approvalCount(1))
            .to.equal(0n);

        expect(await contract.isApproved(1))
            .to.equal(false);

        expect(await contract.hasVoted(
            1, member1.address
        )).to.equal(false);
    });

    // Test 5: Fresh approval
    it("Committee members can vote again on a new version", async function () {

        const {
            contract,
            examiner,
            member1,
            member2,
            newHash
        } = await setup();

        await contract.connect(member1)
            .approvePaper(1, 1);

        await contract.connect(member2)
            .approvePaper(1, 1);

        await contract.connect(examiner)
            .modifyPaper(1, 1, newHash, "new-cid");

        await contract.connect(member1)
            .approvePaper(1, 2);

        await contract.connect(member2)
            .approvePaper(1, 2);

        expect(await contract.approvalCount(1))
            .to.equal(2n);

        expect(await contract.isApproved(1))
            .to.equal(true);
    });

    // Test 6: Rejection mechanism
    it("Two rejection votes reject the paper", async function () {

        const {
            contract,
            member1,
            member2,
            member3
        } = await setup();

        await contract.connect(member1)
            .rejectPaper(1, 1);

        expect(await contract.isRejected(1))
            .to.equal(false);

        await expect(
            contract.connect(member2)
                .rejectPaper(1, 1)
        ).to.emit(contract, "PaperRejected")
         .withArgs(1n);

        expect(await contract.rejectionCount(1))
            .to.equal(2n);

        expect(await contract.isRejected(1))
            .to.equal(true);

        expect(await contract.isApproved(1))
            .to.equal(false);

        await expect(
            contract.connect(member3)
                .approvePaper(1, 1)
        ).to.be.revertedWith("Paper already rejected");
    });

    // Test 7: Modify rejected paper
    it("Rejected paper can be modified and approved again", async function () {

        const {
            contract,
            examiner,
            member1,
            member2,
            newHash
        } = await setup();

        await contract.connect(member1)
            .rejectPaper(1, 1);

        await contract.connect(member2)
            .rejectPaper(1, 1);

        await contract.connect(examiner)
            .modifyPaper(1, 1, newHash, "new-cid");

        expect(await contract.rejectionCount(1))
            .to.equal(0n);

        expect(await contract.isRejected(1))
            .to.equal(false);

        await contract.connect(member1)
            .approvePaper(1, 2);

        await contract.connect(member2)
            .approvePaper(1, 2);

        expect(await contract.isApproved(1))
            .to.equal(true);
    });

    // Test 8: Reject old-version votes
    it("Cannot approve an outdated paper version", async function () {

        const {
            contract,
            examiner,
            member1,
            newHash
        } = await setup();

        await contract.connect(examiner)
            .modifyPaper(1, 1, newHash, "new-cid");

        await expect(
            contract.connect(member1)
                .approvePaper(1, 1)
        ).to.be.revertedWith(
            "Incorrect paper version"
        );

        await expect(
            contract.connect(member1)
                .rejectPaper(1, 1)
        ).to.be.revertedWith(
            "Incorrect paper version"
        );
    });

    // Test 9: Prevent conflicting votes
    it("Member cannot approve and reject the same version", async function () {

        const { contract, member1 } =
            await setup();

        await contract.connect(member1)
            .approvePaper(1, 1);

        await expect(
            contract.connect(member1)
                .rejectPaper(1, 1)
        ).to.be.revertedWith("Already voted");

        expect(await contract.approvalCount(1))
            .to.equal(1n);

        expect(await contract.rejectionCount(1))
            .to.equal(0n);
    });

});
