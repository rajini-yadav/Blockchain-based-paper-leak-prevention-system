import { useState } from 'react';

import {
    UserPlus,
    ShieldCheck,
    CalendarClock
} from 'lucide-react';

import {
    authorizeExaminer,
    authorizeOfficer,
    schedulePaper
} from '../services/admin';

import './AdminPanel.css';

function AdminPanel({
    account,
    papers,
    onRefresh,
    loading
}) {

    const [examinerAddress, setExaminerAddress] =
        useState('');

    const [officerAddress, setOfficerAddress] =
        useState('');

    const [paperId, setPaperId] =
        useState('');

    const [dateTime, setDateTime] =
        useState('');

    const [busy, setBusy] = useState(false);

    const [success, setSuccess] = useState('');

    const [error, setError] = useState('');

    // Only approved, unscheduled papers

    const approvedPapers = papers.filter(
        paper => paper.status === 'Approved'
    );

    // Common transaction handler

    async function performAction(action, message) {

        setBusy(true);
        setError('');
        setSuccess('');

        try {

            await action();

            setSuccess(message);

            onRefresh();

            return true;

        } catch (err) {

            if (
                err.code === 'ACTION_REJECTED' ||
                err.code === 4001
            ) {
                setError('Transaction cancelled by user');
            } else {
                setError(
                    err.reason ||
                    err.shortMessage ||
                    err.message
                );
            }

            return false;

        } finally {

            setBusy(false);

        }
    }

    // Examiner registration

    async function handleExaminer(event) {

        event.preventDefault();

        const completed = await performAction(
            () => authorizeExaminer(
                examinerAddress,
                account
            ),
            'Examiner authorized successfully'
        );

        if (completed) {
            setExaminerAddress('');
        }
    }

    // Release officer registration

    async function handleOfficer(event) {

        event.preventDefault();

        const completed = await performAction(
            () => authorizeOfficer(
                officerAddress,
                account
            ),
            'Release officer authorized successfully'
        );

        if (completed) {
            setOfficerAddress('');
        }
    }

    // Schedule examination paper

    async function handleSchedule(event) {

        event.preventDefault();

        const selectedPaper = approvedPapers.find(
            paper => paper.id === paperId
        );

        if (!selectedPaper) {

            setSuccess('');
            setError('Select an approved question paper');

            return;
        }

        const completed = await performAction(

            () => schedulePaper(
                selectedPaper.id,
                selectedPaper.version,
                dateTime,
                account
            ),

            `Paper #${paperId} scheduled for ` +
            new Date(dateTime).toLocaleString()

        );

        if (completed) {
            setPaperId('');
            setDateTime('');
        }
    }

    return (

        <section className="admin-panel">

            <h2>Administrator Operations</h2>

            {success && (
                <div
                    className="admin-success"
                    role="status"
                >
                    {success}
                </div>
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

            <div className="admin-grid">

                {/* Authorize examiner */}

                <form
                    className="admin-card"
                    onSubmit={handleExaminer}
                >

                    <h3>
                        <UserPlus size={22} />
                        Authorize Examiner
                    </h3>

                    <p>
                        Grant permission to create and
                        submit examination papers.
                    </p>

                    <label>
                        Examiner Wallet Address

                        <input
                            type="text"
                            value={examinerAddress}
                            onChange={event =>
                                setExaminerAddress(
                                    event.target.value
                                )
                            }
                            placeholder="0x..."
                            disabled={busy}
                            required
                        />

                    </label>

                    <button
                        type="submit"
                        disabled={busy}
                    >
                        Authorize Examiner
                    </button>

                </form>

                {/* Authorize release officer */}

                <form
                    className="admin-card"
                    onSubmit={handleOfficer}
                >

                    <h3>
                        <ShieldCheck size={22} />
                        Authorize Officer
                    </h3>

                    <p>
                        Grant permission to release
                        approved examination papers.
                    </p>

                    <label>
                        Officer Wallet Address

                        <input
                            type="text"
                            value={officerAddress}
                            onChange={event =>
                                setOfficerAddress(
                                    event.target.value
                                )
                            }
                            placeholder="0x..."
                            disabled={busy}
                            required
                        />

                    </label>

                    <button
                        type="submit"
                        disabled={busy}
                    >
                        Authorize Officer
                    </button>

                </form>

            </div>

            {/* Schedule release */}

            <form
                className="admin-card schedule-card"
                onSubmit={handleSchedule}
            >

                <h3>
                    <CalendarClock size={22} />
                    Schedule Question Paper Release
                </h3>

                <p>
                    Only papers with the required
                    committee approval can be scheduled.
                </p>

                <div className="schedule-fields">

                    <label>
                        Select Approved Paper

                        <select
                            value={paperId}
                            onChange={event =>
                                setPaperId(
                                    event.target.value
                                )
                            }
                            disabled={busy || loading}
                            required
                        >

                            <option value="">
                                Select question paper
                            </option>

                            {approvedPapers.map(paper => (

                                <option
                                    key={paper.id}
                                    value={paper.id}
                                >
                                    Paper #{paper.id}
                                    {' — Version '}
                                    {paper.version}
                                </option>

                            ))}

                        </select>

                    </label>

                    <label>
                        Release Date and Time (Local)

                        <input
                            type="datetime-local"
                            value={dateTime}
                            onChange={event =>
                                setDateTime(
                                    event.target.value
                                )
                            }
                            disabled={busy}
                            required
                        />

                    </label>

                </div>

                {!loading &&
                 approvedPapers.length === 0 && (

                    <p className="admin-notice">
                        No approved, unscheduled papers
                        among the recent records.
                    </p>

                )}

                <button
                    type="submit"
                    disabled={
                        busy ||
                        loading ||
                        approvedPapers.length === 0
                    }
                >
                    Schedule Release
                </button>

            </form>

        </section>
    );
}

export default AdminPanel;