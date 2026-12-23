import {
    encryptPaper,
    decryptPaper
} from './aes.js';

import {
    encryptAESKey,
    decryptAESKey
} from './rsa.js';

import {
    generateHash,
    verifyHash
} from './hash.js';

// Prepare encrypted paper for storage
export function preparePaper(content, publicKey) {

    const { key, encryptedPaper } = encryptPaper(content);

    try {

        const packageData = {
            formatVersion: 1,
            algorithm: 'aes-256-gcm',

            ciphertext:
                encryptedPaper.ciphertext.toString('base64'),

            iv:
                encryptedPaper.iv.toString('base64'),

            authTag:
                encryptedPaper.authTag.toString('base64')
        };

        const packageBytes = Buffer.from(
            JSON.stringify(packageData),
            'utf8'
        );

        return {
            packageBytes,
            paperHash: generateHash(packageBytes),
            encryptedKey: encryptAESKey(key, publicKey)
        };

    } finally {
        key.fill(0);
    }
}

// Validate and decode Base64 data
function decodeBase64(value) {

    if (typeof value !== 'string' || !value) {
        throw new Error('Invalid package field');
    }

    const bytes = Buffer.from(value, 'base64');

    if (bytes.toString('base64') !== value) {
        throw new Error('Invalid Base64');
    }

    return bytes;
}

// Internal function only.
// Release authorization is not implemented yet.
export function recoverPaper(
    packageBytes,
    encryptedKey,
    expectedHash,
    privateKey
) {

    // Verify integrity before decryption
    if (!verifyHash(packageBytes, expectedHash)) {
        throw new Error('Paper integrity verification failed');
    }

    const data = JSON.parse(
        packageBytes.toString('utf8')
    );

    if (
        data?.formatVersion !== 1 ||
        data.algorithm !== 'aes-256-gcm'
    ) {
        throw new Error('Unsupported paper package');
    }

    const encryptedPaper = {
        ciphertext: decodeBase64(data.ciphertext),
        iv: decodeBase64(data.iv),
        authTag: decodeBase64(data.authTag)
    };

    if (
        encryptedPaper.iv.length !== 12 ||
        encryptedPaper.authTag.length !== 16
    ) {
        throw new Error('Invalid encryption parameters');
    }

    const key = decryptAESKey(
        encryptedKey,
        privateKey
    );

    try {
        return decryptPaper(encryptedPaper, key);

    } finally {
        key.fill(0);
    }
}