import { useState, useEffect } from 'react';

import {
    FileText,
    RefreshCw,
    Clock,
    CheckCircle,
    XCircle
} from 'lucide-react';

import { getMyPapers } from '../services/blockchain';

import './MyPapers.css';

function formatDate(timestamp) {

    if (!timestamp) {
        return 'Not scheduled';
    }

    return new Date(
        timestamp * 1000
    ).toLocaleString();
}

function MyPapers({ account }) {

    const [papers, setPapers] = useState([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState('');

    const [refresh, setRefresh] = useState(0);

    const [filter, setFilter] = useState('All');

    // Retrieve examiner's papers

    useEffect(() => {

        let active = true;

        getMyPapers(account)

            .then(result => {

                if (active) {
                    setPapers(result);
                    setError('');
                }

            })

            .catch(err => {

                if (active) {
                    setPapers([]);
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

    }, [account, refresh]);

    // Refresh paper records

    function refreshPapers() {

        setLoading(true);
        setError('');
        setRefresh(value => value + 1);

    }

    // Filter papers according to status

    const filteredPapers = papers.filter(paper =>

        filter === 'All' ||
        paper.status === filter

    );

    return (

        <section className="my-papers">

            <div className="my-papers-heading">

                <div>

                    <h1>My Question Papers</h1>

                    <p>
                        Track your submitted question
                        papers and committee decisions.
                    </p>

                </div>

                <button

                    className="refresh-button"

                    onClick={refreshPapers}

                    disabled={loading}

                >

                    <RefreshCw size={17} />

                    Refresh Papers

                </button>

            </div>

            {/* Filter by status */}

            <div className="my-papers-filter">

                <label htmlFor="paper-status">
                    Filter by status:
                </label>

                <select

                    id="paper-status"

                    value={filter}

                    onChange={event =>
                        setFilter(event.target.value)
                    }

                >

                    <option value="All">All Papers</option>

                    <option value="Pending">Pending</option>

                    <option value="Approved">Approved</option>

                    <option value="Rejected">Rejected</option>

                    <option value="Scheduled">Scheduled</option>

                    <option value="Released">Released</option>

                </select>

            </div>

            {loading && (

                <p>Loading your question papers...</p>

            )}

            {error && (

                <p
                    className="dashboard-error"
                    role="alert"
                >

                    {error}

                </p>

            )}

            {!loading && !error && (

                <p className="my-papers-count">

                    Showing {filteredPapers.length} of
                    {' '}{papers.length} papers

                </p>

            )}

            {!loading &&
             !error &&
             filteredPapers.length === 0 && (

                <div className="my-paper-card">

                    <FileText size={30} />

                    <p>No matching question papers found.</p>

                </div>

            )}

            {!loading && !error && (

                <div className="my-papers-grid">

                    {filteredPapers.map(paper => (

                        <article

                            className="my-paper-card"

                            key={paper.id}

                        >

                            <div className="my-paper-title">

                                <h3>

                                    <FileText size={22} />

                                    Paper #{paper.id}

                                </h3>

                                <span

                                    className={
                                        'paper-status ' +
                                        paper.status.toLowerCase()
                                    }

                                >

                                    {paper.status}

                                </span>

                            </div>

                            <p>

                                Version: {paper.version}

                            </p>

                            <div className="my-paper-dates">

                                <p>

                                    <strong>
                                        Current Version Submitted
                                    </strong>

                                    <br />

                                    {formatDate(
                                        paper.submittedAt
                                    )}

                                </p>

                                <p>

                                    <strong>
                                        Scheduled Release
                                    </strong>

                                    <br />

                                    {formatDate(
                                        paper.releaseTime
                                    )}

                                </p>

                            </div>

                            <div className="my-paper-votes">

                                <div className="approval-count">

                                    <CheckCircle size={21} />

                                    <p>Approvals</p>

                                    <h2>{paper.approvals}/2</h2>

                                </div>

                                <div className="rejection-count">

                                    <XCircle size={21} />

                                    <p>Rejections</p>

                                    <h2>{paper.rejections}/2</h2>

                                </div>

                            </div>

                            {paper.status === 'Pending' && (

                                <div className="paper-message">

                                    <Clock size={18} />

                                    Awaiting committee decision.

                                </div>

                            )}

                            {paper.status === 'Approved' && (

                                <div className="paper-message">

                                    Awaiting administrator scheduling.

                                </div>

                            )}

                            {paper.status === 'Rejected' && (

                                <div className="revision-notice">

                                    This paper has been rejected.
                                    Secure modification will be
                                    available after backend integration.

                                </div>

                            )}

                            {paper.status === 'Scheduled' && (

                                <div className="paper-message">

                                    Release time has been scheduled.

                                </div>

                            )}

                            {paper.status === 'Released' && (

                                <div className="released-notice">

                                    Paper released successfully.

                                </div>

                            )}

                        </article>

                    ))}

                </div>

            )}

        </section>

    );
}

export default MyPapers;