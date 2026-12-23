import {
    randomBytes,
    createCipheriv,
    createDecipheriv
} from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';

// Encrypt question paper
export function encryptPaper(content) {

    if (typeof content !== 'string' || !content.trim()) {
        throw new Error('Question paper cannot be empty');
    }

    // Generate a random 256-bit AES key
    const key = randomBytes(32);

    // Generate a random initialization vector
    const iv = randomBytes(12);

    const cipher = createCipheriv(
        ALGORITHM,
        key,
        iv,
        { authTagLength: 16 }
    );

    const ciphertext = Buffer.concat([
        cipher.update(content, 'utf8'),
        cipher.final()
    ]);

    const authTag = cipher.getAuthTag();

    return {
        key,
        encryptedPaper: {
            ciphertext,
            iv,
            authTag
        }
    };
}

// Decrypt question paper
export function decryptPaper(encryptedPaper, key) {

    const { ciphertext, iv, authTag } = encryptedPaper;

    const decipher = createDecipheriv(
        ALGORITHM,
        key,
        iv,
        { authTagLength: 16 }
    );

    decipher.setAuthTag(authTag);

    const plaintext = Buffer.concat([
        decipher.update(ciphertext),
        decipher.final()
    ]);

    return plaintext.toString('utf8');
}