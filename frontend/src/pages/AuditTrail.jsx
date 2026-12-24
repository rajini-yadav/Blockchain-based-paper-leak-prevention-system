import { useState, useEffect } from 'react';

import {
    History,
    RefreshCw,
    Search
} from 'lucide-react';

import {
    getAuditLogs
} from '../services/audit';

import './AuditTrail.css';

function AuditTrail() {

    const [logs, setLogs] = useState([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState('');

    const [refresh, setRefresh] = useState(0);

    const [search, setSearch] = useState('');

    // Load audit records from blockchain

    useEffect(() => {

        let active = true;

        getAuditLogs()

            .then(result => {

                if (active) {
                    setLogs(result);
                    setError('');
                }

            })

            .catch(err => {

                if (active) {
                    setLogs([]);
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

    }, [refresh]);

    // Refresh blockchain records

    function refreshLogs() {

        setLoading(true);

        setError('');

        setRefresh(value => value + 1);

    }

    // Filter audit records

    const query = search.trim().toLowerCase();

    const filteredLogs = logs.filter(log => {

        const searchableText = [

            log.activity,

            log.paperId
                ? `Paper #${log.paperId}`
                : '',

            log.performedBy,

            log.transactionHash,

            log.details

        ].join(' ').toLowerCase();

        return searchableText.includes(query);

    });

    return (

        <section className="audit-panel">

            <div className="audit-heading">

                <div>

                    <h2>
                        <History size={24} />
                        Blockchain Audit Trail
                    </h2>

                    <p>
                        View the latest examination
                        activities recorded on blockchain.
                    </p>

                </div>

                <button

                    className="refresh-button"

                    onClick={refreshLogs}

                    disabled={loading}

                >

                    <RefreshCw size={17} />

                    Refresh Logs

                </button>

            </div>

            <div className="audit-search">

                <Search size={20} />

                <input

                    type="search"

                    aria-label="Search audit records"

                    placeholder="Search activity, paper ID or wallet address..."

                    value={search}

                    onChange={event =>
                        setSearch(event.target.value)
                    }

                />

            </div>

            {loading && (

                <p>Loading blockchain audit records...</p>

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

                <p className="audit-count">

                    Showing {filteredLogs.length} of
                    {' '}{logs.length} recent records

                </p>

            )}

            {!loading &&
             !error &&
             filteredLogs.length === 0 && (

                <p>No matching audit records found.</p>

            )}

            {!loading &&
             !error &&
             filteredLogs.length > 0 && (

                <div className="audit-table-wrapper">

                    <table className="audit-table">

                        <thead>

                            <tr>

                                <th>Activity</th>

                                <th>Paper ID</th>

                                <th>Performed By</th>

                                <th>Date & Time</th>

                                <th>Details</th>

                                <th>Transaction</th>

                            </tr>

                        </thead>

                        <tbody>

                            {filteredLogs.map(log => (

                                <tr key={log.id}>

                                    <td>

                                        <span className="audit-event">

                                            {log.activity}

                                        </span>

                                    </td>

                                    <td>

                                        {log.paperId
                                            ? `#${log.paperId}`
                                            : '—'}

                                    </td>

                                    <td>

                                        <span
                                            title={log.performedBy}
                                            className="audit-address"
                                        >

                                            {log.performedBy.startsWith('0x')
                                                ? log.performedBy.slice(0, 8) +
                                                  '...' +
                                                  log.performedBy.slice(-4)
                                                : log.performedBy}

                                        </span>

                                    </td>

                                    <td>

                                        {log.timestamp !== null
                                            ? new Date(
                                                log.timestamp * 1000
                                              ).toLocaleString()
                                            : 'Unavailable'}

                                    </td>

                                    <td className="audit-details">

                                        {log.details}

                                    </td>

                                    <td>

                                        <span
                                            className="audit-address"
                                            title={log.transactionHash}
                                        >

                                            {log.transactionHash.slice(0, 10)}

                                            ...

                                            {log.transactionHash.slice(-4)}

                                        </span>

                                        <small className="audit-block">

                                            Block #{log.blockNumber}

                                        </small>

                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                </div>

            )}

        </section>

    );
}

export default AuditTrail;