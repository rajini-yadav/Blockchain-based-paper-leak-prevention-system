import test from 'node:test';
import assert from 'node:assert/strict';

import {
    mkdtempSync,
    readFileSync,
    rmSync
} from 'node:fs';

import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { randomBytes } from 'node:crypto';

import {
    initializeKeys,
    loadKeys
} from '../src/keyManager.js';

import {
    encryptAESKey,
    decryptAESKey
} from '../src/rsa.js';

// Use temporary storage for testing only
const directory = mkdtempSync(
    join(tmpdir(), 'exam-keys-')
);

const passphrase = 'test-only-long-passphrase';

// Remove temporary test keys after testing
test.after(() => {

    rmSync(directory, {
        recursive: true,
        force: true
    });
});

initializeKeys(directory, passphrase);

// Test 1: Persistent key recovery
test('Keys persist and decrypt after reloading', () => {

    const first = loadKeys(directory, passphrase);

    const aesKey = randomBytes(32);

    const encrypted = encryptAESKey(
        aesKey,
        first.publicKey
    );

    const second = loadKeys(directory, passphrase);

    const recovered = decryptAESKey(
        encrypted,
        second.privateKey
    );

    assert.deepEqual(recovered, aesKey);

    assert.equal(first.keyId, second.keyId);
});

// Test 2: Encrypted private key storage
test('Private key file is encrypted', () => {

    const pem = readFileSync(
        join(directory, 'private.pem'),
        'utf8'
    );

    assert.match(
        pem,
        /^-----BEGIN ENCRYPTED PRIVATE KEY-----/
    );
});

// Test 3: Incorrect passphrase
test('Wrong passphrase is rejected', () => {

    assert.throws(() =>
        loadKeys(directory, 'wrong-test-passphrase')
    );
});

// Test 4: Prevent accidental key replacement
test('Existing key cannot be overwritten', () => {

    const before = loadKeys(
        directory,
        passphrase
    ).keyId;

    assert.throws(
        () => initializeKeys(directory, passphrase),
        { code: 'EEXIST' }
    );

    assert.equal(
        loadKeys(directory, passphrase).keyId,
        before
    );
});

// Test 5: Missing key
test('Missing key does not silently regenerate', () => {

    assert.throws(
        () => loadKeys(
            join(directory, 'missing'),
            passphrase
        ),
        { code: 'ENOENT' }
    );
});

// Test 6: Invalid passphrase
test('Short passphrase is rejected', () => {

    assert.throws(
        () => initializeKeys(directory, 'short'),
        /strong passphrase/
    );
});