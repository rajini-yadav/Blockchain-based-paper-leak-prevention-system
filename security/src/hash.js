import { createHash } from 'node:crypto';

// Generate SHA-256 hash
export function generateHash(data) {

    if (!Buffer.isBuffer(data)) {
        throw new TypeError('Expected a Buffer');
    }

    return '0x' + createHash('sha256')
        .update(data)
        .digest('hex');
}

// Verify data integrity
export function verifyHash(data, expectedHash) {

    if (
        typeof expectedHash !== 'string' ||
        !/^0x[0-9a-fA-F]{64}$/.test(expectedHash)
    ) {
        throw new Error('Invalid SHA-256 hash');
    }

    return generateHash(data) === expectedHash.toLowerCase();
}