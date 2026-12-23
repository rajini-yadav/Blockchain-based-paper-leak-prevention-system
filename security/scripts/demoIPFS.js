import { join } from 'node:path';

import { loadKeys } from '../src/keyManager.js';

import {
    preparePaper,
    recoverPaper
} from '../src/paperPackage.js';

import {
    uploadToIPFS,
    downloadFromIPFS
} from '../src/ipfs.js';

async function main() {

    const directory = join(
        process.env.LOCALAPPDATA,
        'ExamPaperSecurity'
    );

    const { publicKey, privateKey } = loadKeys(
        directory,
        process.env.RSA_KEY_PASSPHRASE
    );

    const paper = `
        SAMPLE QUESTION PAPER

        Subject: Operating Systems

        Q1. Explain deadlock.
        Q2. Explain virtual memory.
        Q3. Describe CPU scheduling.
    `;

    console.log('\n=== IPFS SECURITY WORKFLOW ===\n');

    const result = preparePaper(paper, publicKey);

    console.log('1. Paper encrypted successfully');

    console.log('2. AES key protected using RSA');

    console.log('3. SHA-256 hash:', result.paperHash);

    const cid = await uploadToIPFS(
        result.packageBytes
    );

    console.log('4. Encrypted paper uploaded');

    console.log('CID:', cid);

    const downloaded = await downloadFromIPFS(
        cid,
        result.paperHash
    );

    console.log('5. Encrypted paper downloaded');

    console.log('6. Integrity verification passed');

    const recovered = recoverPaper(
        downloaded,
        result.encryptedKey,
        result.paperHash,
        privateKey
    );

    if (recovered !== paper) {
        throw new Error('Paper recovery failed');
    }

    console.log('7. Original paper recovered');

    console.log('\n=== WORKFLOW COMPLETED ===');
}

main().catch(error => {

    console.error('IPFS workflow failed:', error.message);

    process.exitCode = 1;
});