import { useState } from 'react';
import { Check, X } from 'lucide-react';

import { voteOnPaper } from '../services/blockchain';

function CommitteeVote({
    paper,
    account,
    onRefresh
}) {

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    async function handleVote(decision) {

        const confirmed = window.confirm(
            `Are you sure you want to ${decision} ` +
            `Paper #${paper.id}, Version ${paper.version}?`
        );

        if (!confirmed) return;

        setLoading(true);
        setError('');

        try {

            await voteOnPaper(
                paper.id,
                paper.version,
                decision,
                account
            );

            onRefresh();

        } catch (err) {

            setError(
                err.shortMessage ||
                err.reason ||
                err.message
            );

        } finally {

            setLoading(false);

        }
    }

    return (
        <div className="committee-vote">

            <p className="vote-count">
                Approvals: {paper.approvals}/2
                <br />
                Rejections: {paper.rejections}/2
            </p>

            {paper.status !== 'Pending' ? (

                <p className="vote-info">
                    Voting closed
                </p>

            ) : paper.hasVoted ? (

                <p className="vote-info">
                    You have already voted
                </p>

            ) : paper.examiner.toLowerCase() ===
                  account.toLowerCase() ? (

                <p className="vote-info">
                    Cannot vote on your own paper
                </p>

            ) : (

                <div className="vote-actions">

                    <button
                        className="approve-button"
                        disabled={loading}
                        onClick={() =>
                            handleVote('approve')
                        }
                    >
                        <Check size={16} />
                        Approve
                    </button>

                    <button
                        className="reject-button"
                        disabled={loading}
                        onClick={() =>
                            handleVote('reject')
                        }
                    >
                        <X size={16} />
                        Reject
                    </button>

                </div>

            )}

            {loading && (
                <p className="vote-info">
                    Waiting for transaction confirmation...
                </p>
            )}

            {error && (
                <p className="dashboard-error" role="alert">
                    {error}
                </p>
            )}

        </div>
    );
}

export default CommitteeVote;