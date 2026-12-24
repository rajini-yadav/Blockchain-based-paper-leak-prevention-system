import { useState, useEffect } from 'react';

import {
    ShieldCheck,
    LayoutDashboard,
    FileText,
    FilePlus,
    Clock,
    CheckCircle,
    XCircle,
    RefreshCw,
    Wallet
} from 'lucide-react';

import { getDashboardPapers } from '../services/blockchain';

import CreatePaper from './CreatePaper';
import CommitteeVote from './CommitteeVote';
import AdminPanel from './AdminPanel';
import ReleasePanel from './ReleasePanel';
import AuditTrail from './AuditTrail';
import MyPapers from './MyPapers';

import './Dashboard.css';

function Dashboard({ account, roles }) {

    const [papers, setPapers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [refresh, setRefresh] = useState(0);
    const [activePage, setActivePage] = useState('dashboard');

    // Identify user roles

    const role = roles[0];

    const isExaminer = roles.includes('Examiner');

    const isCommittee = roles.includes('Committee Member');

    const isAdmin = roles.includes('Administrator');

    const isOfficer = roles.includes('Release Officer');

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

    // Retrieve blockchain records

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

    // Calculate statistics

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
            icon: XCircle
        },
        {
            title: 'Released',
            value: released,
            icon: ShieldCheck
        }
    ];

    // Render the selected page

    function renderPage() {

        if (activePage === 'create-paper' && isExaminer) {
            return <CreatePaper />;
        }

        if (activePage === 'my-papers' && isExaminer) {
            return <MyPapers account={account} />;
        }

        return (

            <section className="dashboard-content">

                {/* Dashboard heading */}

                <div className="dashboard-heading">

                    <div>
                        <h1>{role} Dashboard</h1>
                        <p>{descriptions[role]}</p>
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

                {/* Statistics */}

                <div className="stats-grid">

                    {stats.map(stat => {

                        const Icon = stat.icon;

                        return (

                            <div
                                className="stat-card"
                                key={stat.title}
                            >
                                <Icon size={24} />

                                <p>{stat.title}</p>

                                <h2>
                                    {loading || error
                                        ? '—'
                                        : stat.value}
                                </h2>
                            </div>

                        );

                    })}

                </div>

                {/* Administrator operations */}

                {isAdmin && (
                    <AdminPanel
                        account={account}
                        papers={papers}
                        onRefresh={refreshDashboard}
                        loading={loading}
                    />
                )}

                {/* Release officer operations */}

                {isOfficer && (
                    <ReleasePanel
                        account={account}
                        papers={papers}
                        loading={loading}
                        onRefresh={refreshDashboard}
                    />
                )}

                {/* Administrator audit trail */}

                {isAdmin && (
                    <AuditTrail />
                )}

                {/* Recent question papers */}

                <section className="papers-panel">

                    <h2>Recent Question Papers</h2>

                    {loading && (
                        <p>Loading blockchain records...</p>
                    )}

                    {error && (
                        <p
                            className="dashboard-error"
                            role="alert"
                        >
                            {error}
                        </p>
                    )}

                    {!loading &&
                     !error &&
                     papers.length === 0 && (
                        <p>No question papers found.</p>
                    )}

                    {!loading &&
                     !error &&
                     papers.length > 0 && (

                        <div className="table-wrapper">

                            <table>

                                <thead>

                                    <tr>

                                        <th>Paper ID</th>
                                        <th>Version</th>
                                        <th>Approvals</th>
                                        <th>Rejections</th>
                                        <th>Status</th>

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

        );
    }

    // Main dashboard layout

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

                {/* Dashboard button */}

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

                {/* Examiner navigation */}

                {isExaminer && (

                    <>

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

                        <button

                            className={
                                'sidebar-nav ' +
                                (activePage === 'my-papers'
                                    ? 'nav-selected'
                                    : '')
                            }

                            onClick={() =>
                                setActivePage('my-papers')
                            }

                        >

                            <FileText size={19} />

                            My Question Papers

                        </button>

                    </>

                )}

                {/* Connected wallet */}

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

                    <span>Examination Management</span>

                    <span className="network-label">
                        ● Hardhat Local
                    </span>

                </header>

                {renderPage()}

            </main>

        </div>

    );
}

export default Dashboard;