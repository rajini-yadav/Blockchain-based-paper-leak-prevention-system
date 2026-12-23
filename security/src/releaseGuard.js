// Validate whether a paper is eligible for decryption

export async function validateRelease(
    contract,
    provider,
    { paperId, version, authenticatedAddress }
) {

    // Validate input
    if (
        typeof paperId !== 'bigint' ||
        paperId <= 0n ||
        typeof version !== 'bigint' ||
        version <= 0n
    ) {
        throw new Error('Invalid paper ID or version');
    }

    if (
        typeof authenticatedAddress !== 'string' ||
        !/^0x[0-9a-fA-F]{40}$/.test(authenticatedAddress) ||
        /^0x0{40}$/i.test(authenticatedAddress)
    ) {
        throw new Error('Invalid wallet address');
    }

    // Verify local blockchain network
    const network = await provider.getNetwork();

    if (network.chainId !== 31337n) {
        throw new Error('Incorrect blockchain network');
    }

    // Read the latest blockchain block
    const block = await provider.getBlock('latest');

    if (!block) {
        throw new Error('Blockchain unavailable');
    }

    const options = {
        blockTag: block.number
    };

    // Check release officer authorization
    const authorized = await contract.releaseOfficers(
        authenticatedAddress,
        options
    );

    if (!authorized) {
        throw new Error('Unauthorized release officer');
    }

    // Retrieve trusted paper information
    const paper = await contract.getPaper(
        paperId,
        options
    );

    // Verify paper ID and version
    if (paper.paperId !== paperId) {
        throw new Error('Incorrect paper ID');
    }

    if (paper.version !== version) {
        throw new Error('Incorrect paper version');
    }

    // Check committee approval
    const approved = await contract.isApproved(
        paperId,
        options
    );

    if (!approved) {
        throw new Error('Paper not approved');
    }

    // Check scheduled release time
    const scheduledTime = await contract.releaseTime(
        paperId,
        options
    );

    if (scheduledTime === 0n) {
        throw new Error('Paper not scheduled');
    }

    if (BigInt(block.timestamp) < scheduledTime) {
        throw new Error('Release time not reached');
    }

    // Verify official release
    const released = await contract.released(
        paperId,
        options
    );

    if (!released) {
        throw new Error('Paper not officially released');
    }

    // Validate metadata
    if (
        !/^0x[0-9a-fA-F]{64}$/.test(paper.paperHash) ||
        typeof paper.ipfsCID !== 'string' ||
        !paper.ipfsCID
    ) {
        throw new Error('Invalid paper metadata');
    }

    // Return trusted blockchain metadata
    return {
        paperId,
        version,
        cid: paper.ipfsCID,
        paperHash: paper.paperHash
    };
}