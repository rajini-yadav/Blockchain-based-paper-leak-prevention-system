
import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();

describe("ExamPaper", function () {

    async function setup() {
        const [admin, examiner, stranger] =
            await ethers.getSigners();

        const contract =
            await ethers.deployContract("ExamPaper");

        await contract.waitForDeployment();

        return { contract, admin, examiner, stranger };
    }

    it("Should initialize the administrator", async function () {
        const { contract, admin } = await setup();

        expect(await contract.admin())
            .to.equal(admin.address);
    });

    it("Admin should authorize an examiner", async function () {
        const { contract, examiner } = await setup();

        await contract.addExaminer(examiner.address);

        expect(await contract.examiners(examiner.address))
            .to.equal(true);
    });

    it("Unauthorized user cannot add an examiner", async function () {
        const { contract, examiner, stranger } = await setup();

        await expect(
            contract.connect(stranger)
                .addExaminer(examiner.address)
        ).to.be.revertedWith("Only admin allowed");
    });

    it("Authorized examiner can submit a paper", async function () {
        const { contract, examiner } = await setup();

        await contract.addExaminer(examiner.address);

        const hash = ethers.sha256(
            ethers.toUtf8Bytes("Sample encrypted paper")
        );

        await expect(
            contract.connect(examiner)
                .submitPaper(hash, "demo-cid")
        ).to.emit(contract, "PaperSubmitted")
         .withArgs(1n, examiner.address, hash);

        expect(await contract.paperCount()).to.equal(1n);

        const paper = await contract.getPaper(1);

        expect(paper.examiner).to.equal(examiner.address);
        expect(paper.paperHash).to.equal(hash);
        expect(paper.ipfsCID).to.equal("demo-cid");
    });

    it("Unauthorized user cannot submit a paper", async function () {
        const { contract, stranger } = await setup();

        const hash = ethers.sha256(
            ethers.toUtf8Bytes("Sample encrypted paper")
        );

        await expect(
            contract.connect(stranger)
                .submitPaper(hash, "demo-cid")
        ).to.be.revertedWith("Only examiner allowed");
    });

    it("Cannot retrieve a nonexistent paper", async function () {
        const { contract } = await setup();

        await expect(contract.getPaper(1))
            .to.be.revertedWith("Paper does not exist");
    });

});
