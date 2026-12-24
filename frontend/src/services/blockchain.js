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
    'function isApproved(uint256) view returns (bool)',
    'function isRejected(uint256) view returns (bool)',
    'function released(uint256) view returns (bool)',
    'function releaseTime(uint256) view returns (uint256)'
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

        papers.push({
            id: id.toString(),
            version: paper.version.toString(),
            examiner: paper.examiner,
            approvals: Number(approvals),
            status
        });
    }

    return papers;
}