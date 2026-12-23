import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';

import {
    encryptPaper,
    decryptPaper
} from '../src/aes.js';

const paper = 'Q1. Explain operating systems.';

// Test 1: Correct decryption
test('Correct key recovers the original paper', () => {

    const { key, encryptedPaper } = encryptPaper(paper);

    assert.equal(
        decryptPaper(encryptedPaper, key),
        paper
    );
});

// Test 2: Incorrect key
test('Wrong key cannot decrypt the paper', () => {

    const { encryptedPaper } = encryptPaper(paper);

    assert.throws(() =>
        decryptPaper(encryptedPaper, randomBytes(32))
    );
});

// Test 3: Tampering detection
test('Modified ciphertext is rejected', () => {

    const { key, encryptedPaper } = encryptPaper(paper);

    encryptedPaper.ciphertext[0] ^= 1;

    assert.throws(() =>
        decryptPaper(encryptedPaper, key)
    );
});

// Test 4: Unique encryption keys
test('Each encryption generates a fresh key and IV', () => {

    const first = encryptPaper(paper);
    const second = encryptPaper(paper);

    assert.notDeepEqual(first.key, second.key);

    assert.notDeepEqual(
        first.encryptedPaper.iv,
        second.encryptedPaper.iv
    );
});

// Test 5: Empty paper validation
test('Empty question paper is rejected', () => {

    assert.throws(() => encryptPaper('   '));
});