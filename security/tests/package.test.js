import test from 'node:test';
import assert from 'node:assert/strict';

import {
    generateHash,
    verifyHash
} from '../src/hash.js';

import {
    generateRSAKeys
} from '../src/rsa.js';

import {
    preparePaper,
    recoverPaper
} from '../src/paperPackage.js';

const { publicKey, privateKey } = generateRSAKeys();

const paper = 'Q1. Explain operating systems.';

// Test 1: Known SHA-256 value
test('SHA-256 matches a known value', () => {

    assert.equal(
        generateHash(Buffer.from('abc')),
        '0xba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
    );
});

// Test 2: Hash verification
test('Modified data fails hash verification', () => {

    const hash = generateHash(Buffer.from('original'));

    assert.equal(
        verifyHash(Buffer.from('modified'), hash),
        false
    );
});

// Test 3: Complete encryption and recovery
test('Encrypted package recovers the original paper', () => {

    const p = preparePaper(paper, publicKey);

    assert.equal(
        recoverPaper(
            p.packageBytes,
            p.encryptedKey,
            p.paperHash,
            privateKey
        ),
        paper
    );
});

// Test 4: Check package contents
test('Package does not contain plaintext or raw AES key', () => {

    const p = preparePaper(paper, publicKey);

    const data = JSON.parse(
        p.packageBytes.toString('utf8')
    );

    assert.equal(
        p.packageBytes.includes(Buffer.from(paper)),
        false
    );

    assert.deepEqual(
        Object.keys(data).sort(),
        [
            'algorithm',
            'authTag',
            'ciphertext',
            'formatVersion',
            'iv'
        ]
    );
});

// Test 5: Package tampering
test('Modified package is rejected before decryption', () => {

    const p = preparePaper(paper, publicKey);

    p.packageBytes[0] ^= 1;

    assert.throws(() =>
        recoverPaper(
            p.packageBytes,
            p.encryptedKey,
            p.paperHash,
            privateKey
        ),
        /integrity verification failed/
    );
});

// Test 6: Prevent key swapping
test('Different papers cannot exchange encrypted keys', () => {

    const first = preparePaper(paper, publicKey);
    const second = preparePaper(paper, publicKey);

    assert.throws(() =>
        recoverPaper(
            first.packageBytes,
            second.encryptedKey,
            first.paperHash,
            privateKey
        )
    );
});

// Test 7: Unique package hashes
test('Repeated encryption produces different package hashes', () => {

    const first = preparePaper(paper, publicKey);
    const second = preparePaper(paper, publicKey);

    assert.notEqual(
        first.paperHash,
        second.paperHash
    );
});