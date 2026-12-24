import {
    BrowserProvider,
    Contract,
    isAddress
} from 'ethers';

const CONTRACT_ADDRESS =
    import.meta.env.VITE_EXAM_PAPER_ADDRESS;

const ABI = [
    'function releaseOfficers(address) view returns (bool)',
    'function releaseTime(uint256) view returns (uint256)',
    'function isReleaseReady(uint256) view returns (bool)',
    'function released(uint256) view returns (bool)',
    'function releasePaper(uint256, uint256)'
];

// Connect to smart contract

async function getReleaseContract() {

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

    const contract = new Contract(
        CONTRACT_ADDRESS,
        ABI,
        provider
    );

    return { contract, provider };
}

// Retrieve release details from blockchain

export async function getReleaseInfo(paperId) {

    const { contract, provider } =
        await getReleaseContract();

    const [
        releaseTime,
        ready,
        released,
        block
    ] = await Promise.all([

        contract.releaseTime(paperId),
        contract.isReleaseReady(paperId),
        contract.released(paperId),
        provider.getBlock('latest')

    ]);

    if (!block) {
        throw new Error('Unable to read blockchain time');
    }

    return {
        releaseTime: Number(releaseTime),
        ready,
        released,
        blockchainTime: block.timestamp
    };
}

// Release a scheduled paper

export async function releaseScheduledPaper(
    paperId,
    version,
    account
) {

    const { contract, provider } =
        await getReleaseContract();

    const signer = await provider.getSigner();

    const signerAddress = await signer.getAddress();

    if (
        signerAddress.toLowerCase() !==
        account.toLowerCase()
    ) {
        throw new Error(
            'Wallet changed. Please reconnect.'
        );
    }

    const authorized =
        await contract.releaseOfficers(signerAddress);

    if (!authorized) {
        throw new Error(
            'Only authorized release officers can release papers'
        );
    }

    if (await contract.released(paperId)) {
        throw new Error('Paper is already released');
    }

    if (!await contract.isReleaseReady(paperId)) {
        throw new Error(
            'Paper is not ready for release'
        );
    }

    const writableContract =
        contract.connect(signer);

    const transaction =
        await writableContract.releasePaper(
            paperId,
            version
        );

    const receipt = await transaction.wait();

    if (!receipt || receipt.status !== 1) {
        throw new Error('Release transaction failed');
    }

    return receipt.hash;
}