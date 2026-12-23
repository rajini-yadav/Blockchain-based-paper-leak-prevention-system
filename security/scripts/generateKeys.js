import {
    initializeKeys,
    loadKeys
} from '../src/keyManager.js';

import { join } from 'node:path';

try {

    if (!process.env.LOCALAPPDATA) {
        throw new Error('LOCALAPPDATA is not configured');
    }

    const directory = join(
        process.env.LOCALAPPDATA,
        'ExamPaperSecurity'
    );

    const passphrase = process.env.RSA_KEY_PASSPHRASE;

    const command = process.argv[2];

    if (command === 'init') {

        initializeKeys(directory, passphrase);

        console.log('RSA key generated successfully');

    } else if (command !== 'check') {

        throw new Error('Use init or check');
    }

    const { keyId } = loadKeys(
        directory,
        passphrase
    );

    console.log('RSA key loaded successfully');
    console.log('Storage location:', directory);
    console.log('Key ID:', keyId);

} catch (error) {

    console.error('Key management error:', error.message);
    process.exitCode = 1;
}