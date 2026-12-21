
import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();

describe("Committee Approval", function () {

    async function setup() {

        const [
            admin,
            examiner,
            member1,
            member2,
            member3,
            stranger
        ] = await ethers.getSigners();

        const contract =
            await ethers.deployContract("ExamPaper");

        await contract.waitForDeployment();

        await contract.addExaminer(examiner.address);

        const hash = ethers.sha256(
            ethers.toUtf8Bytes("Sample encrypted paper")
        );

        await contract.connect(examiner)
            .submitPaper(hash, "demo-cid");

        const members = [
            member1.address,
            member2.address,
            member3.address
        ];

        return {
            contract,
            admin,
            examiner,
            member1,
            member2,
            member3,
            stranger,
            members
        };
    }

    // Test 1: Committee configuration
    it("Admin can configure three distinct committee members", async function () {

        const { contract, members } = await setup();

        await expect(
            contract.configureCommittee([
                members[0],
                members[0],
                members[2]
            ])
        ).to.be.revertedWith("Duplicate committee member");

        await expect(
            contract.configureCommittee([
                ethers.ZeroAddress,
                members[1],
                members[2]
            ])
        ).to.be.revertedWith("Invalid committee address");

        await contract.configureCommittee(members);

        expect(await contract.committeeConfigured())
            .to.equal(true);

        for (const member of members) {
            expect(await contract.committeeMembers(member))
                .to.equal(true);
        }

        await expect(
            contract.configureCommittee(members)
        ).to.be.revertedWith("Committee already configured");
    });

    // Test 2: Unauthorized configuration
    it("Unauthorized user cannot configure committee", async function () {

        const { contract, stranger, members } =
            await setup();

        await expect(
            contract.connect(stranger)
                .configureCommittee(members)
        ).to.be.revertedWith("Only admin allowed");
    });

    // Test 3: Unauthorized approval
    it("Unauthorized user cannot approve paper", async function () {

        const { contract, stranger, members } =
            await setup();

        await contract.configureCommittee(members);

        await expect(
            contract.connect(stranger).approvePaper(1,1)
        ).to.be.revertedWith(
            "Only committee member allowed"
        );
    });

    // Test 4: Invalid paper ID
    it("Cannot approve a nonexistent paper", async function () {

        const { contract, member1, members } =
            await setup();

        await contract.configureCommittee(members);

        await expect(
            contract.connect(member1).approvePaper(99,1)
        ).to.be.revertedWith("Paper does not exist");
    });

    // Test 5: One approval is insufficient
    it("One approval does not approve the paper", async function () {

        const { contract, member1, members } =
            await setup();

        await contract.configureCommittee(members);

        await contract.connect(member1).approvePaper(1,1);

        expect(await contract.approvalCount(1))
            .to.equal(1n);

        expect(await contract.isApproved(1))
            .to.equal(false);
    });

    // Test 6: Two approvals are sufficient
    it("Two distinct approvals approve the paper", async function () {

        const {
            contract,
            member1,
            member2,
            member3,
            members
        } = await setup();

        await contract.configureCommittee(members);

        await contract.connect(member1).approvePaper(1,1);

        await expect(
            contract.connect(member2).approvePaper(1,1)
        ).to.emit(contract, "PaperApproved")
         .withArgs(1n);

        expect(await contract.approvalCount(1))
            .to.equal(2n);

        expect(await contract.isApproved(1))
            .to.equal(true);

        await expect(
            contract.connect(member3).approvePaper(1,1)
        ).to.be.revertedWith("Paper already approved");
    });

    // Test 7: Duplicate voting
    it("Committee member cannot vote twice", async function () {

        const { contract, member1, members } =
            await setup();

        await contract.configureCommittee(members);

        await contract.connect(member1).approvePaper(1,1);

        await expect(
            contract.connect(member1).approvePaper(1,1)
        ).to.be.revertedWith("Already voted");

        expect(await contract.approvalCount(1))
            .to.equal(1n);
    });

    // Test 8: Self approval
    it("Examiner cannot approve their own paper", async function () {

        const {
            contract,
            examiner,
            member1,
            member2
        } = await setup();

        await contract.configureCommittee([
            examiner.address,
            member1.address,
            member2.address
        ]);

        await expect(
            contract.connect(examiner).approvePaper(1,1)
        ).to.be.revertedWith("Cannot approve own paper");
    });

});
