import test from 'node:test';
import assert from 'node:assert/strict';

import {
    validateRelease
} from '../src/releaseGuard.js';

const officer =
    '0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc';

const hash = '0x' + 'a'.repeat(64);

const cid = 'Qm' + 'a'.repeat(44);

// Simulate blockchain responses
function createMock(overrides = {}) {

    const contract = {

        releaseOfficers: async () =>
            overrides.authorized ?? true,

        getPaper: async () => {

            if (overrides.missing) {
                throw new Error('Paper does not exist');
            }

            return {
                paperId: 1n,
                version: overrides.version ?? 1n,
                paperHash: hash,
                ipfsCID: cid
            };
        },

        isApproved: async () =>
            overrides.approved ?? true,

        releaseTime: async () =>
            overrides.releaseTime ?? 1000n,

        released: async () =>
            overrides.released ?? true
    };

    const provider = {

        getNetwork: async () => ({
            chainId: overrides.chainId ?? 31337n
        }),

        getBlock: async () => {

            if (overrides.rpcError) {
                throw new Error('Blockchain unavailable');
            }

            return {
                number: 10,
                timestamp: overrides.timestamp ?? 1200
            };
        }
    };

    return { contract, provider };
}

const request = {
    paperId: 1n,
    version: 1n,
    authenticatedAddress: officer
};

async function check(overrides = {}) {

    const { contract, provider } =
        createMock(overrides);

    return validateRelease(
        contract,
        provider,
        request
    );
}

// Test 1
test('Authorized officer can access released paper',
    async () => {

        const result = await check();

        assert.equal(result.cid, cid);
        assert.equal(result.paperHash, hash);
    }
);

// Test 2
test('Unauthorized officer is rejected',
    async () => {

        await assert.rejects(
            check({ authorized: false }),
            /Unauthorized release officer/
        );
    }
);

// Test 3
test('Nonexistent paper is rejected',
    async () => {

        await assert.rejects(
            check({ missing: true }),
            /Paper does not exist/
        );
    }
);

// Test 4
test('Incorrect paper version is rejected',
    async () => {

        await assert.rejects(
            check({ version: 2n }),
            /Incorrect paper version/
        );
    }
);

// Test 5
test('Unapproved paper is rejected',
    async () => {

        await assert.rejects(
            check({ approved: false }),
            /Paper not approved/
        );
    }
);

// Test 6
test('Unscheduled paper is rejected',
    async () => {

        await assert.rejects(
            check({ releaseTime: 0n }),
            /Paper not scheduled/
        );
    }
);

// Test 7
test('Early decryption is blocked',
    async () => {

        await assert.rejects(
            check({ timestamp: 900 }),
            /Release time not reached/
        );
    }
);

// Test 8
test('Scheduled time alone does not permit decryption',
    async () => {

        await assert.rejects(
            check({ released: false }),
            /Paper not officially released/
        );
    }
);

// Test 9
test('Invalid wallet address is rejected',
    async () => {

        const { contract, provider } = createMock();

        await assert.rejects(
            validateRelease(
                contract,
                provider,
                {
                    ...request,
                    authenticatedAddress: 'invalid'
                }
            ),
            /Invalid wallet address/
        );
    }
);

// Test 10
test('Incorrect blockchain network is rejected',
    async () => {

        await assert.rejects(
            check({ chainId: 1n }),
            /Incorrect blockchain network/
        );
    }
);

// Test 11
test('Access is blocked when blockchain is unavailable',
    async () => {

        await assert.rejects(
            check({ rpcError: true }),
            /Blockchain unavailable/
        );
    }
);