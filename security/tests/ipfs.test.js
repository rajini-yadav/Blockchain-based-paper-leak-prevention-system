import test from 'node:test';
import assert from 'node:assert/strict';

import {
    uploadToIPFS,
    downloadFromIPFS
} from '../src/ipfs.js';

import { generateHash } from '../src/hash.js';

process.env.PINATA_JWT = 'test-token';
process.env.PINATA_GATEWAY = 'test.mypinata.cloud';

const cid = 'Qm' + 'a'.repeat(44);

const sample = Buffer.from('Mock encrypted package');

// Test 1: Successful upload
test('IPFS upload returns a CID', async () => {

    const mockFetch = async (url, options) => {

        assert.equal(options.method, 'POST');

        assert.equal(
            options.body.get('network'),
            'public'
        );

        const file = options.body.get('file');

        assert.deepEqual(
            Buffer.from(await file.arrayBuffer()),
            sample
        );

        return Response.json({
            data: { cid }
        });
    };

    assert.equal(
        await uploadToIPFS(sample, mockFetch),
        cid
    );
});

// Test 2: Failed upload
test('Failed upload is handled', async () => {

    const mockFetch = async () =>
        new Response(null, { status: 401 });

    await assert.rejects(
        uploadToIPFS(sample, mockFetch),
        /IPFS upload failed/
    );
});

// Test 3: Successful download
test('Downloaded file passes hash verification', async () => {

    const mockFetch = async () =>
        new Response(sample);

    const result = await downloadFromIPFS(
        cid,
        generateHash(sample),
        mockFetch
    );

    assert.deepEqual(result, sample);
});

// Test 4: Reject modified file
test('Tampered download is rejected', async () => {

    const mockFetch = async () =>
        new Response('Modified data');

    await assert.rejects(
        downloadFromIPFS(
            cid,
            generateHash(sample),
            mockFetch
        ),
        /integrity verification failed/
    );
});

// Test 5: Invalid CID
test('Invalid CID is rejected', async () => {

    await assert.rejects(
        downloadFromIPFS(
            '../invalid',
            generateHash(sample)
        ),
        /Invalid IPFS CID/
    );
});

// Test 6: Unavailable file
test('Missing IPFS file is handled', async () => {

    const mockFetch = async () =>
        new Response(null, { status: 404 });

    await assert.rejects(
        downloadFromIPFS(
            cid,
            generateHash(sample),
            mockFetch
        ),
        /IPFS download failed/
    );
});

// Test 7: Empty package
test('Empty upload is rejected', async () => {

    await assert.rejects(
        uploadToIPFS(Buffer.alloc(0)),
        /Invalid package size/
    );
});