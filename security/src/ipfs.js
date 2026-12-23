import { verifyHash } from './hash.js';

const UPLOAD_URL =
    'https://uploads.pinata.cloud/v3/files';

const MAX_FILE_SIZE = 2 * 1024 * 1024;

// Accept common CIDv0 and base32 CIDv1 formats
function validateCID(cid) {

    if (
        typeof cid !== 'string' ||
        !/^(Qm[1-9A-HJ-NP-Za-km-z]{44}|b[a-z2-7]{10,120})$/.test(cid)
    ) {
        throw new Error('Invalid IPFS CID');
    }
}

// Upload encrypted paper to IPFS
export async function uploadToIPFS(
    packageBytes,
    fetchImpl = fetch
) {

    if (
        !Buffer.isBuffer(packageBytes) ||
        packageBytes.length === 0 ||
        packageBytes.length > MAX_FILE_SIZE
    ) {
        throw new Error('Invalid package size');
    }

    const jwt = process.env.PINATA_JWT;

    if (!jwt) {
        throw new Error('PINATA_JWT is missing');
    }

    const form = new FormData();

    form.append(
        'file',
        new Blob([packageBytes], {
            type: 'application/json'
        }),
        'encrypted-paper.json'
    );

    form.append('network', 'public');

    const response = await fetchImpl(UPLOAD_URL, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${jwt}`
        },
        body: form,
        redirect: 'error',
        signal: AbortSignal.timeout(30000)
    });

    if (!response.ok) {

        throw new Error(
            `IPFS upload failed: ${response.status}`
        );
    }

    const result = await response.json();

    const cid = result.data?.cid;

    validateCID(cid);

    return cid;
}

// Download and verify encrypted paper
export async function downloadFromIPFS(
    cid,
    expectedHash,
    fetchImpl = fetch
) {

    validateCID(cid);

    const gateway = process.env.PINATA_GATEWAY;

    if (
        !gateway ||
        !/^[a-z0-9-]+\.mypinata\.cloud$/i.test(gateway)
    ) {
        throw new Error('Invalid Pinata gateway');
    }

    const url = `https://${gateway}/ipfs/${cid}`;

    const response = await fetchImpl(url, {
        redirect: 'error',
        signal: AbortSignal.timeout(30000)
    });

    if (!response.ok || !response.body) {

        throw new Error(
            `IPFS download failed: ${response.status}`
        );
    }

    const chunks = [];

    let size = 0;

    for await (const chunk of response.body) {

        size += chunk.length;

        if (size > MAX_FILE_SIZE) {
            throw new Error('Downloaded file is too large');
        }

        chunks.push(Buffer.from(chunk));
    }

    const packageBytes = Buffer.concat(chunks);

    if (!verifyHash(packageBytes, expectedHash)) {

        throw new Error(
            'Downloaded paper integrity verification failed'
        );
    }

    return packageBytes;
}