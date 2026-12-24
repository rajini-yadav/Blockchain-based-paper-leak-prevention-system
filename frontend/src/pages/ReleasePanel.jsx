import { useState, useEffect } from 'react';

import {
    LockKeyhole,
    LockOpen,
    CalendarClock,
    RefreshCw
} from 'lucide-react';

import {
    getReleaseInfo,
    releaseScheduledPaper
} from '../services/release';

import './AdminPanel.css';

function ReleaseCard({
    paper,
    account,
    onRefresh
}) {

    const [info, setInfo] = useState(null);

    const [loading, setLoading] = useState(true);

    const [busy, setBusy] = useState(false);

    const [error, setError] = useState('');

    const [refresh, setRefresh] = useState(0);

    // Read release information from blockchain

    useEffect(() => {

        let active = true;

        getReleaseInfo(paper.id)

            .then(result => {

                if (active) {
                    setInfo(result);
                    setError('');
                }

            })

            .catch(err => {

                if (active) {
                    setInfo(null);
                    setError(err.message);
                }

            })

            .finally(() => {

                if (active) {
                    setLoading(false);
                }

            });

        return () => {
            active = false;
        };

    }, [paper.id, paper.version, refresh]);

    // Refresh release readiness

    function checkReleaseTime() {

        setLoading(true);

        setRefresh(value => value + 1);

    }

    // Execute release transaction

    async function handleRelease() {

        const confirmed = window.confirm(
            `Release Paper #${paper.id}, ` +
            `Version ${paper.version}? ` +
            `This action cannot be undone.`
        );

        if (!confirmed) return;

        setBusy(true);
        setError('');

        try {

            await releaseScheduledPaper(
                paper.id,
                paper.version,
                account
            );

            onRefresh();

        } catch (err) {

            if (
                err.code === 'ACTION_REJECTED' ||
                err.code === 4001
            ) {

                setError(
                    'Transaction cancelled by user'
                );

            } else {

                setError(
                    err.reason ||
                    err.shortMessage ||
                    err.message
                );

            }

        } finally {

            setBusy(false);

        }
    }

    return (

        <div className="admin-card">

            <h3>

                <CalendarClock size={22} />

                Paper #{paper.id} — Version {paper.version}

            </h3>

            <p>

                Committee Approvals: {paper.approvals}/2

            </p>

            {loading && (

                <p>Checking blockchain release time...</p>

            )}

            {!loading && info && (

                <>

                    <p>

                        <strong>Scheduled release:</strong>

                        <br />

                        {new Date(
                            info.releaseTime * 1000
                        ).toLocaleString()}

                    </p>

                    <p>

                        <strong>Latest blockchain time:</strong>

                        <br />

                        {new Date(
                            info.blockchainTime * 1000
                        ).toLocaleString()}

                    </p>

                    {info.released ? (

                        <div className="admin-success">

                            Paper already released.

                        </div>

                    ) : info.ready ? (

                        <div className="admin-success">

                            <LockOpen size={18} />

                            {' '}Paper is ready for release.

                        </div>

                    ) : (

                        <div className="admin-error">

                            <LockKeyhole size={18} />

                            {' '}Release time has not been
                            reached or release is not permitted.

                        </div>

                    )}

                </>

            )}

            {error && (

                <div
                    className="admin-error"
                    role="alert"
                >

                    {error}

                </div>

            )}

            {busy && (

                <div className="admin-notice">

                    Confirm the transaction in MetaMask.

                    Waiting for blockchain confirmation...

                </div>

            )}

            <div className="vote-actions">

                <button

                    type="button"

                    onClick={checkReleaseTime}

                    disabled={loading || busy}

                >

                    <RefreshCw size={16} />

                    {' '}Check Release Time

                </button>

                <button

                    type="button"

                    onClick={handleRelease}

                    disabled={
                        loading ||
                        busy ||
                        !info?.ready ||
                        info?.released
                    }

                >

                    <LockOpen size={16} />

                    {' '}Release Paper

                </button>

            </div>

        </div>

    );
}

function ReleasePanel({
    account,
    papers,
    loading,
    onRefresh
}) {

    const scheduledPapers = papers.filter(
        paper => paper.status === 'Scheduled'
    );

    return (

        <section className="admin-panel">

            <h2>Scheduled Question Papers</h2>

            <p>

                Release approved examination papers
                after their scheduled release time.

            </p>

            {loading ? (

                <p>Loading scheduled papers...</p>

            ) : scheduledPapers.length === 0 ? (

                <div className="admin-notice">

                    No scheduled question papers found
                    among the recent records.

                </div>

            ) : (

                <div className="admin-grid">

                    {scheduledPapers.map(paper => (

                        <ReleaseCard

                            key={`${paper.id}-${paper.version}`}

                            paper={paper}

                            account={account}

                            onRefresh={onRefresh}

                        />

                    ))}

                </div>

            )}

        </section>

    );
}

export default ReleasePanel;