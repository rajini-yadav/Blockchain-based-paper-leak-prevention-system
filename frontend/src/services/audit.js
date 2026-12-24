import {
    BrowserProvider,
    Interface,
    isAddress
} from 'ethers';

const CONTRACT_ADDRESS =
    import.meta.env.VITE_EXAM_PAPER_ADDRESS;

// Events from ExamPaper.sol

const EVENT_ABI = [
    'event ExaminerAdded(address indexed examiner)',

    'event ReleaseOfficerAdded(address indexed officer)',

    'event CommitteeConfigured(address[3] members)',

    'event PaperSubmitted(uint256 indexed paperId, address indexed examiner, bytes32 paperHash)',

    'event ApprovalCast(uint256 indexed paperId, address indexed member, uint256 totalApprovals)',

    'event RejectionCast(uint256 indexed paperId, address indexed member, uint256 totalRejections)',

    'event PaperApproved(uint256 indexed paperId)',

    'event PaperRejected(uint256 indexed paperId)',

    'event PaperModified(uint256 indexed paperId, uint256 version, bytes32 newHash, string newCID)',

    'event PaperScheduled(uint256 indexed paperId, uint256 version, uint256 scheduledTime)',

    'event PaperReleased(uint256 indexed paperId, uint256 version, address indexed officer, uint256 releasedAt)',

    'event PaperAccessRequested(uint256 indexed paperId, uint256 indexed version, address indexed officer)'
];

const EVENT_LABELS = {

    ExaminerAdded: 'Examiner Authorized',

    ReleaseOfficerAdded: 'Release Officer Authorized',

    CommitteeConfigured: 'Committee Configured',

    PaperSubmitted: 'Paper Submitted',

    ApprovalCast: 'Approval Cast',

    RejectionCast: 'Rejection Cast',

    PaperApproved: 'Paper Approved',

    PaperRejected: 'Paper Rejected',

    PaperModified: 'Paper Modified',

    PaperScheduled: 'Release Scheduled',

    PaperReleased: 'Paper Released',

    PaperAccessRequested: 'Paper Access Requested'
};

// Generate additional event information

function getEventDetails(event) {

    const args = event.args;

    switch (event.name) {

        case 'ExaminerAdded':
            return `Examiner: ${args.examiner}`;

        case 'ReleaseOfficerAdded':
            return `Officer: ${args.officer}`;

        case 'CommitteeConfigured':
            return Array.from(args.members).join(', ');

        case 'PaperSubmitted':
            return `Paper hash: ${args.paperHash}`;

        case 'ApprovalCast':
            return `Approvals: ${args.totalApprovals}/2`;

        case 'RejectionCast':
            return `Rejections: ${args.totalRejections}/2`;

        case 'PaperApproved':
            return 'Required approvals reached';

        case 'PaperRejected':
            return 'Required rejections reached';

        case 'PaperModified':
            return `New version: ${args.version}`;

        case 'PaperScheduled':
            return (
                'Release time: ' +
                new Date(
                    Number(args.scheduledTime) * 1000
                ).toLocaleString()
            );

        case 'PaperReleased':
            return `Released version: ${args.version}`;

        case 'PaperAccessRequested':
            return `Access requested for version ${args.version}`;

        default:
            return '';
    }
}

// Retrieve actual blockchain events

export async function getAuditLogs() {

    if (!window.ethereum) {
        throw new Error('MetaMask is not installed');
    }

    const provider = new BrowserProvider(
        window.ethereum
    );

    const network = await provider.getNetwork();

    if (network.chainId !== 31337n) {
        throw new Error('Switch to Hardhat Local network');
    }

    if (!isAddress(CONTRACT_ADDRESS || '')) {
        throw new Error('Invalid contract address');
    }

    const code = await provider.getCode(
        CONTRACT_ADDRESS
    );

    if (code === '0x') {
        throw new Error('Smart contract is not deployed');
    }

    const contractInterface =
        new Interface(EVENT_ABI);

    const logs = await provider.getLogs({

        address: CONTRACT_ADDRESS,

        fromBlock: 0,

        toBlock: 'latest'

    });

    // Display newest events first

    logs.sort((a, b) =>
        b.blockNumber - a.blockNumber ||
        b.index - a.index
    );

    // Cache requests for events in the same block
    // or transaction

    const blocks = new Map();
    const transactions = new Map();

    const auditLogs = [];

    for (const log of logs) {

        const event = contractInterface.parseLog(log);

        if (!event) continue;

        if (!blocks.has(log.blockNumber)) {

            blocks.set(
                log.blockNumber,
                await provider.getBlock(log.blockNumber)
            );

        }

        if (!transactions.has(log.transactionHash)) {

            transactions.set(
                log.transactionHash,
                await provider.getTransaction(
                    log.transactionHash
                )
            );

        }

        const block = blocks.get(log.blockNumber);

        const transaction = transactions.get(
            log.transactionHash
        );

        auditLogs.push({

            id: `${log.transactionHash}-${log.index}`,

            event: event.name,

            activity: EVENT_LABELS[event.name],

            paperId:
                event.args.paperId?.toString() || null,

            performedBy:
                transaction?.from || 'Unknown',

            timestamp:
                block ? block.timestamp : null,

            transactionHash:
                log.transactionHash,

            blockNumber:
                log.blockNumber,

            details:
                getEventDetails(event)

        });

        // Display up to 50 latest audit events

        if (auditLogs.length >= 50) {
            break;
        }
    }

    return auditLogs;
}