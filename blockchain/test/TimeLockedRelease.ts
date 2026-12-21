
import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();

describe("Time Locked Release", function () {

    async function setup(approved = true) {

        const [
            admin,
            examiner,
            member1,
            member2,
            member3,
            officer,
            stranger
        ] = await ethers.getSigners();

        const contract =
            await ethers.deployContract("ExamPaper");

        await contract.waitForDeployment();

        await contract.addExaminer(examiner.address);

        await contract.configureCommittee([
            member1.address,
            member2.address,
            member3.address
        ]);

        await contract.addReleaseOfficer(
            officer.address
        );

        const hash = ethers.sha256(
            ethers.toUtf8Bytes("Encrypted exam paper")
        );

        const newHash = ethers.sha256(
            ethers.toUtf8Bytes("Modified exam paper")
        );

        await contract.connect(examiner)
            .submitPaper(hash, "original-cid");

        if (approved) {

            await contract.connect(member1)
                .approvePaper(1, 1);

            await contract.connect(member2)
                .approvePaper(1, 1);
        }

        const block =
            await ethers.provider.getBlock("latest");

        const scheduledTime =
            block!.timestamp + 3600;

        return {
            contract,
            admin,
            examiner,
            member1,
            member2,
            member3,
            officer,
            stranger,
            scheduledTime,
            newHash
        };
    }

    // Test 1: Release officer authorization
    it("Admin can authorize release officers", async function () {

        const { contract, officer, stranger } =
            await setup();

        expect(
            await contract.releaseOfficers(officer.address)
        ).to.equal(true);

        await expect(
            contract.connect(stranger)
                .addReleaseOfficer(stranger.address)
        ).to.be.revertedWith("Only admin allowed");

        await expect(
            contract.addReleaseOfficer(officer.address)
        ).to.be.revertedWith(
            "Officer already authorized"
        );
    });

    // Test 2: Unauthorized scheduling
    it("Unauthorized user cannot schedule a paper", async function () {

        const { contract, stranger, scheduledTime } =
            await setup();

        await expect(
            contract.connect(stranger)
                .scheduleRelease(1, 1, scheduledTime)
        ).to.be.revertedWith("Only admin allowed");
    });

    // Test 3: Approval requirement
    it("Unapproved paper cannot be scheduled", async function () {

        const { contract, scheduledTime } =
            await setup(false);

        await expect(
            contract.scheduleRelease(
                1, 1, scheduledTime
            )
        ).to.be.revertedWith("Paper not approved");
    });

    // Test 4: Reject past release times
    it("Past release times are rejected", async function () {

        const { contract } = await setup();

        const block =
            await ethers.provider.getBlock("latest");

        const pastTime = block!.timestamp - 60;

        await expect(
            contract.scheduleRelease(1, 1, pastTime)
        ).to.be.revertedWith(
            "Release time must be in future"
        );
    });

    // Test 5: Unauthorized release
    it("Unauthorized user cannot release a paper", async function () {

        const { contract, stranger, scheduledTime } =
            await setup();

        await contract.scheduleRelease(
            1, 1, scheduledTime
        );

        await ethers.provider.send(
            "evm_setNextBlockTimestamp",
            [scheduledTime]
        );

        await expect(
            contract.connect(stranger)
                .releasePaper(1, 1)
        ).to.be.revertedWith(
            "Only release officer allowed"
        );
    });

    // Test 6: Prevent early release
    it("Paper cannot be released before scheduled time", async function () {

        const { contract, officer, scheduledTime } =
            await setup();

        await contract.scheduleRelease(
            1, 1, scheduledTime
        );

        expect(await contract.isReleaseReady(1))
            .to.equal(false);

        await expect(
            contract.connect(officer)
                .releasePaper(1, 1)
        ).to.be.revertedWith(
            "Release time not reached"
        );

        expect(await contract.released(1))
            .to.equal(false);
    });

    // Test 7: Release at scheduled time
    it("Paper can be released at scheduled time", async function () {

        const { contract, officer, scheduledTime } =
            await setup();

        await expect(
            contract.scheduleRelease(
                1, 1, scheduledTime
            )
        ).to.emit(contract, "PaperScheduled")
         .withArgs(1n, 1n, BigInt(scheduledTime));

        await ethers.provider.send(
            "evm_setNextBlockTimestamp",
            [scheduledTime]
        );

        await expect(
            contract.connect(officer)
                .releasePaper(1, 1)
        ).to.emit(contract, "PaperReleased")
         .withArgs(
             1n,
             1n,
             officer.address,
             BigInt(scheduledTime)
         );

        expect(await contract.released(1))
            .to.equal(true);
    });

    // Test 8: Prevent duplicate release
    it("Paper cannot be released twice", async function () {

        const { contract, officer, scheduledTime } =
            await setup();

        await contract.scheduleRelease(
            1, 1, scheduledTime
        );

        await ethers.provider.send(
            "evm_setNextBlockTimestamp",
            [scheduledTime]
        );

        await contract.connect(officer)
            .releasePaper(1, 1);

        await expect(
            contract.connect(officer)
                .releasePaper(1, 1)
        ).to.be.revertedWith(
            "Paper already released"
        );
    });

    // Test 9: Modification invalidates schedule
    it("Paper modification resets the release schedule", async function () {

        const {
            contract,
            examiner,
            member1,
            member2,
            officer,
            scheduledTime,
            newHash
        } = await setup();

        await contract.scheduleRelease(
            1, 1, scheduledTime
        );

        await contract.connect(examiner)
            .modifyPaper(1, 1, newHash, "new-cid");

        expect(await contract.releaseTime(1))
            .to.equal(0n);

        expect(await contract.isApproved(1))
            .to.equal(false);

        expect(await contract.isReleaseReady(1))
            .to.equal(false);

        // Approve the modified version
        await contract.connect(member1)
            .approvePaper(1, 2);

        await contract.connect(member2)
            .approvePaper(1, 2);

        // Fresh scheduling is still required
        await expect(
            contract.connect(officer)
                .releasePaper(1, 2)
        ).to.be.revertedWith("Paper not scheduled");
    });

    // Test 10: Prevent modification after release
    it("Released paper cannot be modified", async function () {

        const {
            contract,
            examiner,
            officer,
            scheduledTime,
            newHash
        } = await setup();

        await contract.scheduleRelease(
            1, 1, scheduledTime
        );

        await ethers.provider.send(
            "evm_setNextBlockTimestamp",
            [scheduledTime]
        );

        await contract.connect(officer)
            .releasePaper(1, 1);

        await expect(
            contract.connect(examiner)
                .modifyPaper(1, 1, newHash, "new-cid")
        ).to.be.revertedWith(
            "Paper already released"
        );
    });

});
