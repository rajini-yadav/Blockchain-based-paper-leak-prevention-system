import {
    BrowserProvider,
    Contract,
    isAddress,
    ZeroAddress
} from 'ethers';

const CONTRACT_ADDRESS =
    import.meta.env.VITE_EXAM_PAPER_ADDRESS;

const ABI = [
    'function admin() view returns (address)',
    'function examiners(address) view returns (bool)',
    'function releaseOfficers(address) view returns (bool)',
    'function addExaminer(address)',
    'function addReleaseOfficer(address)',
    'function isApproved(uint256) view returns (bool)',
    'function released(uint256) view returns (bool)',
    'function releaseTime(uint256) view returns (uint256)',
    'function scheduleRelease(uint256, uint256, uint256)'
];

// Connect to the blockchain as administrator

async function getAdminContract(account) {

    if (!window.ethereum) {
        throw new Error('MetaMask is not installed');
    }

    const provider = new BrowserProvider(window.ethereum);

    const network = await provider.getNetwork();

    if (network.chainId !== 31337n) {
        throw new Error('Switch to Hardhat Local network');
    }

    if (!isAddress(CONTRACT_ADDRESS || '')) {
        throw new Error('Invalid contract address');
    }

    const code = await provider.getCode(CONTRACT_ADDRESS);

    if (code === '0x') {
        throw new Error('Smart contract is not deployed');
    }

    const signer = await provider.getSigner();

    const signerAddress = await signer.getAddress();

    if (
        signerAddress.toLowerCase() !==
        account.toLowerCase()
    ) {
        throw new Error('Wallet changed. Please reconnect.');
    }

    const contract = new Contract(
        CONTRACT_ADDRESS,
        ABI,
        signer
    );

    const adminAddress = await contract.admin();

    if (
        adminAddress.toLowerCase() !==
        signerAddress.toLowerCase()
    ) {
        throw new Error('Only administrator is authorized');
    }

    return { contract, provider };
}

// Validate wallet address

function validateAddress(address) {

    const value = address.trim();

    if (!isAddress(value) || value === ZeroAddress) {
        throw new Error('Enter a valid wallet address');
    }

    return value;
}

// Wait for transaction confirmation

async function confirmTransaction(transaction) {

    const receipt = await transaction.wait();

    if (!receipt || receipt.status !== 1) {
        throw new Error('Transaction failed');
    }

    return receipt.hash;
}

// Authorize examiner

export async function authorizeExaminer(
    address,
    account
) {

    const wallet = validateAddress(address);

    const { contract } =
        await getAdminContract(account);

    if (await contract.examiners(wallet)) {
        throw new Error('Examiner is already authorized');
    }

    const transaction =
        await contract.addExaminer(wallet);

    return confirmTransaction(transaction);
}

// Authorize release officer

export async function authorizeOfficer(
    address,
    account
) {

    const wallet = validateAddress(address);

    const { contract } =
        await getAdminContract(account);

    if (await contract.releaseOfficers(wallet)) {
        throw new Error('Officer is already authorized');
    }

    const transaction =
        await contract.addReleaseOfficer(wallet);

    return confirmTransaction(transaction);
}

// Schedule approved question paper

export async function schedulePaper(
    paperId,
    version,
    dateTime,
    account
) {

    const { contract, provider } =
        await getAdminContract(account);

    const milliseconds =
        new Date(dateTime).getTime();

    if (!Number.isFinite(milliseconds)) {
        throw new Error('Select a valid date and time');
    }

    const timestamp =
        Math.floor(milliseconds / 1000);

    const latestBlock =
        await provider.getBlock('latest');

    if (!latestBlock) {
        throw new Error('Unable to read blockchain time');
    }

    if (timestamp <= latestBlock.timestamp) {
        throw new Error('Release time must be in the future');
    }

    if (!await contract.isApproved(paperId)) {
        throw new Error('Paper is not approved');
    }

    if (await contract.released(paperId)) {
        throw new Error('Paper is already released');
    }

    if (await contract.releaseTime(paperId) !== 0n) {
        throw new Error('Paper is already scheduled');
    }

    const transaction =
        await contract.scheduleRelease(
            paperId,
            version,
            timestamp
        );

    return confirmTransaction(transaction);
}