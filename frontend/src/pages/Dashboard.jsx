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
    Wallet,
    Settings,
    History,
    CalendarClock,
    Users,
    LogOut
} from 'lucide-react';

import { getDashboardPapers } from '../services/blockchain';

import CreatePaper from './CreatePaper';
import CommitteeVote from './CommitteeVote';
import AdminPanel from './AdminPanel';
import ReleasePanel from './ReleasePanel';
import AuditTrail from './AuditTrail';
import MyPapers from './MyPapers';

import './Dashboard.css';

function Dashboard({ account, roles, onExit }) {

    const [papers, setPapers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [refresh, setRefresh] = useState(0);
    const [activePage, setActivePage] = useState('dashboard');

    const role = roles[0];

    const isExaminer = roles.includes('Examiner');
    const isCommittee = roles.includes('Committee Member');
    const isAdmin = roles.includes('Administrator');
    const isOfficer = roles.includes('Release Officer');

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

    function refreshDashboard() {

        setLoading(true);
        setError('');
        setRefresh(value => value + 1);

    }

    // Dashboard navigation

    const menu = [
        {
            id: 'dashboard',
            label: 'Dashboard',
            icon: LayoutDashboard
        }
    ];

    if (isExaminer) {

        menu.push(
            {
                id: 'create-paper',
                label: 'Create Question Paper',
                icon: FilePlus
            },
            {
                id: 'my-papers',
                label: 'My Question Papers',
                icon: FileText
            }
        );
    }

    if (isAdmin) {

        menu.push(
            {
                id: 'admin',
                label: 'Manage Users & Schedule',
                icon: Settings
            },
            {
                id: 'audit',
                label: 'Audit Trail',
                icon: History
            }
        );
    }

    if (isCommittee) {

        menu.push({
            id: 'committee',
            label: 'Committee Voting',
            icon: Users
        });
    }

    if (isOfficer) {

        menu.push({
            id: 'release',
            label: 'Scheduled Releases',
            icon: CalendarClock
        });
    }

    function canLeavePage() {

        if (activePage !== 'create-paper') {
            return true;
        }

        return window.confirm(
            'Leaving the editor will discard your temporary draft. Continue?'
        );
    }

    function navigate(page) {

        if (page === activePage) return;

        if (!canLeavePage()) return;

        setActivePage(page);

        if (
            ['dashboard', 'admin', 'committee', 'release']
                .includes(page)
        ) {
            refreshDashboard();
        }
    }

    function exitDashboard() {

        if (canLeavePage()) {
            onExit();
        }

    }

    // Statistics

    const stats = [
        {
            title: 'Recent Papers',
            value: papers.length,
            icon: FileText
        },
        {
            title: 'Pending',
            value: papers.filter(
                p => p.status === 'Pending'
            ).length,
            icon: Clock
        },
        {
            title: 'Approved / Scheduled',
            value: papers.filter(
                p => ['Approved', 'Scheduled'].includes(p.status)
            ).length,
            icon: CheckCircle
        },
        {
            title: 'Rejected',
            value: papers.filter(
                p => p.status === 'Rejected'
            ).length,
            icon: XCircle
        },
        {
            title: 'Released',
            value: papers.filter(
                p => p.status === 'Released'
            ).length,
            icon: ShieldCheck
        }
    ];

    // Reusable heading

    function renderHeading(title, description) {

        return (

            <div className="dashboard-heading">

                <div>

                    <h1>{title}</h1>

                    <p>{description}</p>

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

        );
    }

    // Reusable paper table

    function renderPaperTable(showVoting) {

        return (

            <section className="papers-panel">

                <h2>

                    {showVoting
                        ? 'Committee Paper Records'
                        : 'Recent Question Papers'}

                </h2>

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

                                    {showVoting && isCommittee && (
                                        <th>Committee Actions</th>
                                    )}

                                </tr>

                            </thead>

                            <tbody>

                                {papers.map(paper => (

                                    <tr key={paper.id}>

                                        <td>#{paper.id}</td>

                                        <td>V{paper.version}</td>

                                        <td>{paper.approvals}/2</td>

                                        <td>{paper.rejections ?? '—'}/2</td>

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

                                        {showVoting && isCommittee && (

                                            <td>

                                                <CommitteeVote
                                                    key={paper.version}
                                                    paper={paper}
                                                    account={account}
                                                    onRefresh={refreshDashboard}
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

        );
    }

    // Display selected page

    function renderPage() {

        if (activePage === 'create-paper' && isExaminer) {
            return <CreatePaper />;
        }

        if (activePage === 'my-papers' && isExaminer) {
            return <MyPapers account={account} />;
        }

        if (activePage === 'admin' && isAdmin) {

            return (

                <section className="dashboard-content">

                    {renderHeading(
                        'Administrator Management',
                        'Authorize users and schedule approved papers.'
                    )}

                    {error ? (
                        <p className="dashboard-error">
                            {error}
                        </p>
                    ) : (
                        <AdminPanel
                            account={account}
                            papers={papers}
                            loading={loading}
                            onRefresh={refreshDashboard}
                        />
                    )}

                </section>

            );
        }

        if (activePage === 'audit' && isAdmin) {

            return (

                <section className="dashboard-content">

                    <AuditTrail />

                </section>

            );
        }

        if (activePage === 'committee' && isCommittee) {

            return (

                <section className="dashboard-content">

                    {renderHeading(
                        'Committee Voting',
                        'Approve or reject registered examination paper records.'
                    )}

                    {renderPaperTable(true)}

                </section>

            );
        }

        if (activePage === 'release' && isOfficer) {

            return (

                <section className="dashboard-content">

                    {renderHeading(
                        'Release Officer Operations',
                        'Release papers after the scheduled examination time.'
                    )}

                    {error ? (
                        <p className="dashboard-error">
                            {error}
                        </p>
                    ) : (
                        <ReleasePanel
                            account={account}
                            papers={papers}
                            loading={loading}
                            onRefresh={refreshDashboard}
                        />
                    )}

                </section>

            );
        }

        // Default dashboard overview

        return (

            <section className="dashboard-content">

                {renderHeading(
                    `${role} Dashboard`,
                    'Monitor examination activities and paper status.'
                )}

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

                {renderPaperTable(false)}

            </section>

        );
    }

    return (

        <div className="dashboard-layout">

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

                {menu.map(item => {

                    const Icon = item.icon;

                    return (

                        <button

                            key={item.id}

                            className={
                                'sidebar-nav ' +
                                (activePage === item.id
                                    ? 'nav-selected'
                                    : '')
                            }

                            onClick={() => navigate(item.id)}

                        >

                            <Icon size={19} />

                            {item.label}

                        </button>

                    );

                })}

                <div className="sidebar-user">

                    <Wallet size={22} />

                    <div>

                        <strong>
                            {roles.join(', ')}
                        </strong>

                        <p title={account}>

                            {account.slice(0, 6)}
                            ...
                            {account.slice(-4)}

                        </p>

                    </div>

                </div>

                <button
                    className="sidebar-nav home-exit-button"
                    onClick={exitDashboard}
                >

                    <LogOut size={19} />

                    Return to Home

                </button>

            </aside>

            <main className="dashboard-main">

                <header className="dashboard-header">

                    <span>

                        {menu.find(
                            item => item.id === activePage
                        )?.label || 'Dashboard'}

                    </span>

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