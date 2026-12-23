import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';

import {
    generateRSAKeys,
    encryptAESKey,
    decryptAESKey
} from '../src/rsa.js';

import {
    encryptPaper,
    decryptPaper
} from '../src/aes.js';

const { publicKey, privateKey } = generateRSAKeys();

const otherKeys = generateRSAKeys();

// Test 1: Recover original AES key
test('RSA recovers the original AES key', () => {

    const aesKey = randomBytes(32);

    const encryptedKey = encryptAESKey(aesKey, publicKey);

    const recoveredKey = decryptAESKey(
        encryptedKey,
        privateKey
    );

    assert.deepEqual(recoveredKey, aesKey);
});

// Test 2: Wrong private key
test('Wrong RSA private key is rejected', () => {

    const aesKey = randomBytes(32);

    const encryptedKey = encryptAESKey(aesKey, publicKey);

    assert.throws(() =>
        decryptAESKey(
            encryptedKey,
            otherKeys.privateKey
        )
    );
});

// Test 3: Tampered encrypted AES key
test('Modified encrypted AES key is rejected', () => {

    const aesKey = randomBytes(32);

    const encryptedKey = encryptAESKey(aesKey, publicKey);

    encryptedKey[0] ^= 1;

    assert.throws(() =>
        decryptAESKey(encryptedKey, privateKey)
    );
});

// Test 4: Invalid AES key
test('Invalid AES key length is rejected', () => {

    assert.throws(() =>
        encryptAESKey(randomBytes(16), publicKey)
    );
});

// Test 5: Complete hybrid encryption
test('AES and RSA recover the original question paper', () => {

    const paper = 'Q1. Explain database normalization.';

    const { key, encryptedPaper } = encryptPaper(paper);

    const encryptedKey = encryptAESKey(key, publicKey);

    const recoveredKey = decryptAESKey(
        encryptedKey,
        privateKey
    );

    const recoveredPaper = decryptPaper(
        encryptedPaper,
        recoveredKey
    );

    assert.equal(recoveredPaper, paper);
});

// Test 6: Randomized RSA encryption
test('RSA produces different ciphertext for the same key', () => {

    const aesKey = randomBytes(32);

    const first = encryptAESKey(aesKey, publicKey);

    const second = encryptAESKey(aesKey, publicKey);

    assert.notDeepEqual(first, second);
});