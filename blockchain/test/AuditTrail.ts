
import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();

describe("Audit Trail", function () {

    async function setup() {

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

        await contract.connect(examiner)
            .submitPaper(hash, "demo-cid");

        // Approve and schedule the paper
        async function schedulePaper() {

            await contract.connect(member1)
                .approvePaper(1, 1);

            await contract.connect(member2)
                .approvePaper(1, 1);

            const block =
                await ethers.provider.getBlock("latest");

            const scheduledTime =
                block!.timestamp + 3600;

            await contract.scheduleRelease(
                1, 1, scheduledTime
            );

            return scheduledTime;
        }

        // Release the paper
        async function releasePaper() {

            const scheduledTime =
                await schedulePaper();

            await ethers.provider.send(
                "evm_setNextBlockTimestamp",
                [scheduledTime]
            );

            await contract.connect(officer)
                .releasePaper(1, 1);
        }

        return {
            contract,
            examiner,
            officer,
            stranger,
            schedulePaper,
            releasePaper
        };
    }

    // Test 1: Unauthorized access
    it("Unauthorized user cannot request paper access",
        async function () {

        const { contract, stranger, releasePaper } =
            await setup();

        await releasePaper();

        await expect(
            contract.connect(stranger)
                .requestPaperAccess(1, 1)
        ).to.be.revertedWith(
            "Only release officer allowed"
        );
    });

    // Test 2: Invalid paper ID
    it("Cannot request access to a nonexistent paper",
        async function () {

        const { contract, officer } =
            await setup();

        await expect(
            contract.connect(officer)
                .requestPaperAccess(99, 1)
        ).to.be.revertedWith(
            "Paper does not exist"
        );
    });

    // Test 3: Pending paper
    it("Cannot access a pending paper",
        async function () {

        const { contract, officer } =
            await setup();

        await expect(
            contract.connect(officer)
                .requestPaperAccess(1, 1)
        ).to.be.revertedWith(
            "Paper not released"
        );
    });

    // Test 4: Scheduled but not released
    it("Cannot access a scheduled paper before release",
        async function () {

        const {
            contract,
            officer,
            schedulePaper
        } = await setup();

        await schedulePaper();

        await expect(
            contract.connect(officer)
                .requestPaperAccess(1, 1)
        ).to.be.revertedWith(
            "Paper not released"
        );
    });

    // Test 5: Time reached but not officially released
    it("Scheduled time alone does not authorize access",
        async function () {

        const {
            contract,
            officer,
            schedulePaper
        } = await setup();

        const scheduledTime =
            await schedulePaper();

        await ethers.provider.send(
            "evm_setNextBlockTimestamp",
            [scheduledTime]
        );

        await ethers.provider.send("evm_mine", []);

        expect(await contract.isReleaseReady(1))
            .to.equal(true);

        await expect(
            contract.connect(officer)
                .requestPaperAccess(1, 1)
        ).to.be.revertedWith(
            "Paper not released"
        );
    });

    // Test 6: Successful access request
    it("Authorized access request generates an audit event",
        async function () {

        const {
            contract,
            officer,
            releasePaper
        } = await setup();

        await releasePaper();

        await expect(
            contract.connect(officer)
                .requestPaperAccess(1, 1)
        ).to.emit(contract, "PaperAccessRequested")
         .withArgs(1n, 1n, officer.address);
    });

    // Test 7: Multiple access requests
    it("Multiple access requests are recorded separately",
        async function () {

        const {
            contract,
            officer,
            releasePaper
        } = await setup();

        await releasePaper();

        await contract.connect(officer)
            .requestPaperAccess(1, 1);

        await contract.connect(officer)
            .requestPaperAccess(1, 1);

        const events = await contract.queryFilter(
            contract.filters.PaperAccessRequested()
        );

        expect(events.length).to.equal(2);
    });

    // Test 8: Outdated paper version
    it("Cannot request access to an outdated version",
        async function () {

        const {
            contract,
            examiner,
            officer
        } = await setup();

        const newHash = ethers.sha256(
            ethers.toUtf8Bytes("Modified exam paper")
        );

        await contract.connect(examiner)
            .modifyPaper(1, 1, newHash, "new-cid");

        await expect(
            contract.connect(officer)
                .requestPaperAccess(1, 1)
        ).to.be.revertedWith(
            "Incorrect paper version"
        );
    });

});
