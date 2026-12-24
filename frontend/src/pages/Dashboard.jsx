import AdminPanel from './AdminPanel';
import { useState, useEffect } from 'react';
import ReleasePanel from './ReleasePanel';
import AuditTrail from './AuditTrail';

import {
    ShieldCheck,
    LayoutDashboard,
    FileText,
    FilePlus,
    Clock,
    CheckCircle,
    RefreshCw,
    Wallet
} from 'lucide-react';

import { getDashboardPapers } from '../services/blockchain';

import CreatePaper from './CreatePaper';
import CommitteeVote from './CommitteeVote';

import './Dashboard.css';

function Dashboard({ account, roles }) {

    const [papers, setPapers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [refresh, setRefresh] = useState(0);

    const [activePage, setActivePage] =
        useState('dashboard');

    const role = roles[0];

    const isExaminer = roles.includes('Examiner');

    const isCommittee =
        roles.includes('Committee Member');

    const descriptions = {

        Administrator:
            'Monitor examination papers and release schedules.',

        Examiner:
            'Manage your question papers and approval status.',

        'Committee Member':
            'Monitor question papers and committee approvals.',

        'Release Officer':
            'Monitor scheduled and released examination papers.'
    };

    // Retrieve papers from blockchain

    useEffect(() => {

        let active = true;

        getDashboardPapers(account, roles)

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

    }, [account, roles, refresh]);

    // Refresh dashboard

    function refreshDashboard() {

        setLoading(true);
        setRefresh(value => value + 1);

    }

    // Calculate paper statistics

    const pending = papers.filter(
        paper => paper.status === 'Pending'
    ).length;

    const approved = papers.filter(
        paper => ['Approved', 'Scheduled'].includes(
            paper.status
        )
    ).length;

    const rejected = papers.filter(
        paper => paper.status === 'Rejected'
    ).length;

    const released = papers.filter(
        paper => paper.status === 'Released'
    ).length;

    const stats = [

        {
            title: 'Recent Papers',
            value: papers.length,
            icon: FileText
        },

        {
            title: 'Pending',
            value: pending,
            icon: Clock
        },

        {
            title: 'Approved / Scheduled',
            value: approved,
            icon: CheckCircle
        },

        {
            title: 'Rejected',
            value: rejected,
            icon: FileText
        },

        {
            title: 'Released',
            value: released,
            icon: ShieldCheck
        }

    ];

    return (

        <div className="dashboard-layout">

            {/* Sidebar */}

            <aside className="dashboard-sidebar">

                <div className="dashboard-brand">

                    <ShieldCheck size={32} />

                    <div>
                        <h2>ExamSecure</h2>
                        <small>Examination Portal</small>
                    </div>

                </div>

                <p className="sidebar-label">
                    WORKSPACE
                </p>

                {/* Dashboard navigation */}

                <button
                    className={
                        'sidebar-nav ' +
                        (activePage === 'dashboard'
                            ? 'nav-selected'
                            : '')
                    }

                    onClick={() => {

                        setActivePage('dashboard');
                        refreshDashboard();

                    }}
                >

                    <LayoutDashboard size={19} />

                    Dashboard

                </button>

                {/* Examiner-only navigation */}

                {isExaminer && (

                    <button

                        className={
                            'sidebar-nav ' +
                            (activePage === 'create-paper'
                                ? 'nav-selected'
                                : '')
                        }

                        onClick={() =>
                            setActivePage('create-paper')
                        }

                    >

                        <FilePlus size={19} />

                        Create Question Paper

                    </button>

                )}

                {/* Connected wallet details */}

                <div className="sidebar-user">

                    <Wallet size={22} />

                    <div>

                        <strong>
                            {roles.join(', ')}
                        </strong>

                        <p>
                            {account.slice(0, 6)}...
                            {account.slice(-4)}
                        </p>

                    </div>

                </div>

            </aside>

            {/* Main content */}

            <main className="dashboard-main">

                <header className="dashboard-header">

                    <span>
                        Examination Management
                    </span>

                    <span className="network-label">

                        ● Hardhat Local

                    </span>

                </header>

                {/* Examiner question paper editor */}

                {activePage === 'create-paper' &&
                 isExaminer ? (

                    <CreatePaper />

                ) : (

                    <section className="dashboard-content">

                        {/* Dashboard heading */}

                        <div className="dashboard-heading">

                            <div>

                                <h1>
                                    {role} Dashboard
                                </h1>

                                <p>
                                    {descriptions[role]}
                                </p>

                            </div>

                            <button

                                className="refresh-button"

                                onClick={refreshDashboard}

                                disabled={loading}

                            >

                                <RefreshCw size={17} />

                                Refresh

                            </button>

                        </div>

                        {/* Statistics cards */}

                        <div className="stats-grid">

                            {stats.map(stat => {

                                const Icon = stat.icon;

                                return (

                                    <div
                                        className="stat-card"
                                        key={stat.title}
                                    >

                                        <Icon size={24} />

                                        <p>
                                            {stat.title}
                                        </p>

                                        <h2>
                                            {loading || error
                                                ? '—'
                                                : stat.value}
                                        </h2>

                                    </div>

                                );

                            })}

                        </div>

                        {/* Recent question papers */}

                        {roles.includes('Administrator') && (
    <AdminPanel
        account={account}
        papers={papers}
        onRefresh={refreshDashboard}
        loading={loading}
    />
)}
{roles.includes('Release Officer') && (
    <ReleasePanel
        account={account}
        papers={papers}
        loading={loading}
        onRefresh={refreshDashboard}
    />
)}

{roles.includes('Administrator') && (
    <AuditTrail />
)}

<section className="papers-panel">

                            <h2>
                                Recent Question Papers
                            </h2>

                            {/* Loading message */}

                            {loading && (

                                <p>
                                    Loading blockchain records...
                                </p>

                            )}

                            {/* Error message */}

                            {error && (

                                <p
                                    className="dashboard-error"
                                    role="alert"
                                >
                                    {error}
                                </p>

                            )}

                            {/* Empty state */}

                            {!loading &&
                             !error &&
                             papers.length === 0 && (

                                <p>
                                    No question papers found.
                                </p>

                            )}

                            {/* Papers table */}

                            {!loading &&
                             !error &&
                             papers.length > 0 && (

                                <div className="table-wrapper">

                                    <table>

                                        <thead>

                                            <tr>

                                                <th>
                                                    Paper ID
                                                </th>

                                                <th>
                                                    Version
                                                </th>

                                                <th>
                                                    Approvals
                                                </th>

                                                <th>
                                                    Rejections
                                                </th>

                                                <th>
                                                    Status
                                                </th>

                                                {isCommittee && (

                                                    <th>
                                                        Committee Actions
                                                    </th>

                                                )}

                                            </tr>

                                        </thead>

                                        <tbody>

                                            {papers.map(paper => (

                                                <tr key={paper.id}>

                                                    <td>
                                                        #{paper.id}
                                                    </td>

                                                    <td>
                                                        V{paper.version}
                                                    </td>

                                                    <td>
                                                        {paper.approvals}/2
                                                    </td>

                                                    <td>
                                                        {paper.rejections ?? '—'}/2
                                                    </td>

                                                    <td>

                                                        <span

                                                            className={
                                                                'paper-status ' +
                                                                paper.status.toLowerCase()
                                                            }

                                                        >

                                                            {paper.status}

                                                        </span>

                                                    </td>

                                                    {/* Committee voting */}

                                                    {isCommittee && (

                                                        <td>

                                                            <CommitteeVote

                                                                paper={paper}

                                                                account={account}

                                                                onRefresh={
                                                                    refreshDashboard
                                                                }

                                                            />

                                                        </td>

                                                    )}

                                                </tr>

                                            ))}

                                        </tbody>

                                    </table>

                                </div>

                            )}

                        </section>

                    </section>

                )}

            </main>

        </div>

    );
}

export default Dashboard;