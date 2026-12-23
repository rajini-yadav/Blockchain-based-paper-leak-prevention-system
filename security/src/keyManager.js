import {
    createPrivateKey,
    createPublicKey,
    createHash,
    generateKeyPairSync
} from 'node:crypto';

import {
    mkdirSync,
    writeFileSync,
    readFileSync
} from 'node:fs';

import { join } from 'node:path';

// Validate the private key passphrase
function validatePassphrase(passphrase) {

    if (
        typeof passphrase !== 'string' ||
        passphrase.length < 16
    ) {
        throw new Error(
            'Use a strong passphrase of at least 16 characters'
        );
    }
}

// Generate and save RSA private key
export function initializeKeys(directory, passphrase) {

    validatePassphrase(passphrase);

    mkdirSync(directory, {
        recursive: true,
        mode: 0o700
    });

    const { privateKey } = generateKeyPairSync('rsa', {
        modulusLength: 3072,
        publicExponent: 65537
    });

    const pem = privateKey.export({
        type: 'pkcs8',
        format: 'pem',
        cipher: 'aes-256-cbc',
        passphrase
    });

    writeFileSync(
        join(directory, 'private.pem'),
        pem,
        {
            flag: 'wx',
            mode: 0o600
        }
    );
}

// Load existing RSA keys
export function loadKeys(directory, passphrase) {

    validatePassphrase(passphrase);

    const pem = readFileSync(
        join(directory, 'private.pem'),
        'utf8'
    );

    if (!pem.startsWith(
        '-----BEGIN ENCRYPTED PRIVATE KEY-----'
    )) {
        throw new Error('Expected an encrypted private key');
    }

    const privateKey = createPrivateKey({
        key: pem,
        format: 'pem',
        passphrase
    });

    if (
        privateKey.asymmetricKeyType !== 'rsa' ||
        privateKey.asymmetricKeyDetails.modulusLength < 3072
    ) {
        throw new Error('Invalid RSA key');
    }

    // Derive the corresponding public key
    const publicKey = createPublicKey(privateKey);

    // Generate a unique identifier for this key pair
    const keyId = createHash('sha256')
        .update(publicKey.export({
            type: 'spki',
            format: 'der'
        }))
        .digest('hex');

    return {
        publicKey,
        privateKey,
        keyId
    };
}