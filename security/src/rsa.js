import {
    generateKeyPairSync,
    publicEncrypt,
    privateDecrypt,
    constants
} from 'node:crypto';

// Generate RSA public and private keys
export function generateRSAKeys() {

    return generateKeyPairSync('rsa', {
        modulusLength: 3072,
        publicExponent: 65537
    });
}

// Encrypt the AES key using RSA public key
export function encryptAESKey(aesKey, publicKey) {

    if (!Buffer.isBuffer(aesKey) || aesKey.length !== 32) {
        throw new Error('Invalid AES-256 key');
    }

    return publicEncrypt(
        {
            key: publicKey,
            padding: constants.RSA_PKCS1_OAEP_PADDING,
            oaepHash: 'sha256'
        },
        aesKey
    );
}

// Decrypt the AES key using RSA private key
export function decryptAESKey(encryptedKey, privateKey) {

    const aesKey = privateDecrypt(
        {
            key: privateKey,
            padding: constants.RSA_PKCS1_OAEP_PADDING,
            oaepHash: 'sha256'
        },
        encryptedKey
    );

    if (aesKey.length !== 32) {
        throw new Error('Invalid decrypted AES key');
    }

    return aesKey;
}