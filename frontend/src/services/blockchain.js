import {
    BrowserProvider,
    Contract,
    isAddress
} from 'ethers';

const CONTRACT_ADDRESS =
    import.meta.env.VITE_EXAM_PAPER_ADDRESS;

const ABI = [

    'function admin() view returns (address)',
    'function examiners(address) view returns (bool)',
    'function committeeMembers(address) view returns (bool)',
    'function releaseOfficers(address) view returns (bool)',
    'function paperCount() view returns (uint256)',
    'function getPaper(uint256) view returns (tuple(uint256 paperId, address examiner, bytes32 paperHash, string ipfsCID, uint256 submittedAt, uint256 version))',
    'function approvalCount(uint256) view returns (uint256)',
    'function rejectionCount(uint256) view returns (uint256)',
    'function isApproved(uint256) view returns (bool)',
    'function isRejected(uint256) view returns (bool)',
    'function released(uint256) view returns (bool)',
    'function releaseTime(uint256) view returns (uint256)',
    'function hasVoted(uint256, address) view returns (bool)',
    'function approvePaper(uint256, uint256)',
    'function rejectPaper(uint256, uint256)'

    
];

async function getContract() {

    if (!window.ethereum) {
        throw new Error('MetaMask is not installed');
    }

    const provider = new BrowserProvider(window.ethereum);

    const network = await provider.getNetwork();

    if (network.chainId !== 31337n) {
        throw new Error('Switch to Hardhat Local network');
    }

    if (!CONTRACT_ADDRESS || !isAddress(CONTRACT_ADDRESS)) {
        throw new Error('Invalid contract address');
    }

    const code = await provider.getCode(CONTRACT_ADDRESS);

    if (code === '0x') {
        throw new Error('Smart contract is not deployed');
    }

    return new Contract(
        CONTRACT_ADDRESS,
        ABI,
        provider
    );
}

export async function getUserRoles(address) {

    const contract = await getContract();

    const [
        admin,
        examiner,
        committee,
        officer
    ] = await Promise.all([
        contract.admin(),
        contract.examiners(address),
        contract.committeeMembers(address),
        contract.releaseOfficers(address)
    ]);

    const roles = [];

    if (admin.toLowerCase() === address.toLowerCase()) {
        roles.push('Administrator');
    }

    if (examiner) {
        roles.push('Examiner');
    }

    if (committee) {
        roles.push('Committee Member');
    }

    if (officer) {
        roles.push('Release Officer');
    }

    return roles;
}

export async function getDashboardPapers(address, roles) {

    const contract = await getContract();

    const total = await contract.paperCount();

    const papers = [];

    for (
        let id = total;
        id > 0n && total - id < 20n;
        id--
    ) {

        const paper = await contract.getPaper(id);

        const examinerOnly =
            roles.length === 1 &&
            roles.includes('Examiner');

        if (
            examinerOnly &&
            paper.examiner.toLowerCase() !==
                address.toLowerCase()
        ) {
            continue;
        }

        const [
            approvals,
            approved,
            rejected,
            released,
            releaseTime
        ] = await Promise.all([
            contract.approvalCount(id),
            contract.isApproved(id),
            contract.isRejected(id),
            contract.released(id),
            contract.releaseTime(id)
        ]);

        let status = 'Pending';

        if (released) {
            status = 'Released';
        } else if (rejected) {
            status = 'Rejected';
        } else if (releaseTime > 0n) {
            status = 'Scheduled';
        } else if (approved) {
            status = 'Approved';
        }

        const [rejections, hasVoted] = await Promise.all([
    contract.rejectionCount(id),
    contract.hasVoted(id, address)
]);

papers.push({
    id: id.toString(),
    version: paper.version.toString(),
    examiner: paper.examiner,
    approvals: Number(approvals),
    rejections: Number(rejections),
    hasVoted,
    status
});
    }

    return papers;
}
export async function voteOnPaper(
    paperId,
    version,
    decision,
    account
) {

    const contract = await getContract();

    const signer = await contract.runner.getSigner();

    const signerAddress = await signer.getAddress();

    if (
        signerAddress.toLowerCase() !==
        account.toLowerCase()
    ) {
        throw new Error(
            'Wallet changed. Please reconnect.'
        );
    }

    if (!await contract.committeeMembers(signerAddress)) {
        throw new Error(
            'Only committee members can vote'
        );
    }

    const writableContract = contract.connect(signer);

    let transaction;

    if (decision === 'approve') {

        transaction =
            await writableContract.approvePaper(
                paperId,
                version
            );

    } else if (decision === 'reject') {

        transaction =
            await writableContract.rejectPaper(
                paperId,
                version
            );

    } else {

        throw new Error('Invalid voting decision');

    }

    const receipt = await transaction.wait();

    if (!receipt || receipt.status !== 1) {
        throw new Error('Transaction failed');
    }

    return receipt.hash;
}
export async function getMyPapers(account) {

    const contract = await getContract();

    if (!await contract.examiners(account)) {
        throw new Error('Only authorized examiners are allowed');
    }

    const total = await contract.paperCount();

    const papers = [];

    for (let id = total; id > 0n; id--) {

        const paper = await contract.getPaper(id);

        // Only retrieve papers belonging to this examiner

        if (
            paper.examiner.toLowerCase() !==
            account.toLowerCase()
        ) {
            continue;
        }

        const [
            approvals,
            rejections,
            approved,
            rejected,
            released,
            releaseTime
        ] = await Promise.all([

            contract.approvalCount(id),
            contract.rejectionCount(id),
            contract.isApproved(id),
            contract.isRejected(id),
            contract.released(id),
            contract.releaseTime(id)

        ]);

        let status = 'Pending';

        if (released) {
            status = 'Released';
        } else if (rejected) {
            status = 'Rejected';
        } else if (releaseTime > 0n) {
            status = 'Scheduled';
        } else if (approved) {
            status = 'Approved';
        }

        papers.push({

            id: id.toString(),

            version: paper.version.toString(),

            examiner: paper.examiner,

            submittedAt: Number(paper.submittedAt),

            releaseTime: Number(releaseTime),

            approvals: Number(approvals),

            rejections: Number(rejections),

            status

        });
    }

    return papers;
}