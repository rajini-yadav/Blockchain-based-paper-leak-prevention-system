import {
    useState,
    useEffect,
    useRef,
    useCallback
} from 'react';

import {
    ShieldCheck,
    Wallet,
    LockKeyhole,
    Users,
    Clock,
    History,
    ArrowRight
} from 'lucide-react';

import Dashboard from './pages/Dashboard';
import { getUserRoles } from './services/blockchain';

import './App.css';

const features = [
    {
        icon: LockKeyhole,
        title: 'Advanced Encryption',
        description:
            'Designed to protect question papers using AES-256 and RSA.'
    },
    {
        icon: Users,
        title: 'Committee Approval',
        description:
            'Require two authorized committee approvals before scheduling.'
    },
    {
        icon: Clock,
        title: 'Time-Locked Release',
        description:
            'Prevent examination papers from being released prematurely.'
    },
    {
        icon: History,
        title: 'Blockchain Audit Trail',
        description:
            'Track examination activities through blockchain events.'
    }
];

function App() {

    const [account, setAccount] = useState('');
    const [roles, setRoles] = useState([]);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const requestId = useRef(0);

    const invalidateRequests = useCallback(() => {
        requestId.current++;
    }, []);

    // Connect MetaMask and verify user role

    async function connectWallet() {

        const id = ++requestId.current;

        setError('');
        setAccount('');
        setRoles([]);
        setLoading(true);

        try {

            if (!window.ethereum) {
                throw new Error('Please install MetaMask.');
            }

            const accounts =
                await window.ethereum.request({
                    method: 'eth_requestAccounts'
                });

            if (!accounts.length) {
                throw new Error('No wallet connected.');
            }

            const address = accounts[0];

            const userRoles =
                await getUserRoles(address);

            if (id === requestId.current) {
                setAccount(address);
                setRoles(userRoles);
            }

        } catch (err) {

            if (id === requestId.current) {
                setError(
                    err.shortMessage || err.message
                );
            }

        } finally {

            if (id === requestId.current) {
                setLoading(false);
            }

        }
    }

    // Return to homepage

    function returnHome() {

        invalidateRequests();

        setAccount('');
        setRoles([]);
        setError('');
        setLoading(false);

    }

    // Detect wallet and network changes

    useEffect(() => {

        const ethereum = window.ethereum;

        if (!ethereum) return;

        function resetWallet() {

            invalidateRequests();

            setAccount('');
            setRoles([]);
            setLoading(false);

            setError(
                'Wallet or network changed. Please reconnect.'
            );
        }

        ethereum.on(
            'accountsChanged',
            resetWallet
        );

        ethereum.on(
            'chainChanged',
            resetWallet
        );

        return () => {

            invalidateRequests();

            ethereum.removeListener(
                'accountsChanged',
                resetWallet
            );

            ethereum.removeListener(
                'chainChanged',
                resetWallet
            );

        };

    }, [invalidateRequests]);

    // Authorized user dashboard

    if (account && roles.length > 0) {

        return (
            <Dashboard
                key={account}
                account={account}
                roles={roles}
                onExit={returnHome}
            />
        );
    }

    // Homepage

    return (

        <div className="landing-page">

            <header className="landing-navbar">

                <div className="landing-brand">

                    <ShieldCheck size={34} />

                    <div>
                        <strong>ExamSecure</strong>
                        <small>Examination Portal</small>
                    </div>

                </div>

                <nav className="landing-nav">

                    <a href="#features">
                        Features
                    </a>

                    <a href="#workflow">
                        How It Works
                    </a>

                </nav>

                <button
                    className="landing-button"
                    onClick={connectWallet}
                    disabled={loading}
                >
                    <Wallet size={18} />

                    {loading
                        ? 'Connecting...'
                        : 'Connect Wallet'}

                </button>

            </header>

            <main>

                <section className="landing-hero">

                    <div className="hero-content">

                        <span className="hero-tag">

                            BLOCKCHAIN EXAMINATION PORTAL

                        </span>

                        <h1>

                            Secure examinations.
                            Protect academic
                            <span> integrity.</span>

                        </h1>

                        <p>

                            A blockchain-based examination
                            paper leakage prevention system
                            designed around secure encryption,
                            decentralized storage, committee
                            verification and controlled release.

                        </p>

                        <button

                            className="landing-button hero-button"

                            onClick={connectWallet}

                            disabled={loading}

                        >

                            <Wallet size={20} />

                            {loading
                                ? 'Verifying wallet...'
                                : 'Connect MetaMask'}

                            <ArrowRight size={18} />

                        </button>

                        <p className="network-hint">

                            <span />

                            Local development network
                            · Hardhat 31337

                        </p>

                        {error && (

                            <div
                                className="landing-error"
                                role="alert"
                            >
                                {error}
                            </div>

                        )}

                        {account && roles.length === 0 && (

                            <div
                                className="landing-error"
                                role="alert"
                            >

                                <strong>
                                    Unauthorized wallet
                                </strong>

                                <p>{account}</p>

                                This wallet does not have
                                permission to access ExamSecure.

                            </div>

                        )}

                    </div>

                    <div className="hero-art">

                        <div className="hero-ring ring-one" />

                        <div className="hero-ring ring-two" />

                        <div className="shield-visual">

                            <ShieldCheck size={145} />

                        </div>

                        <div className="visual-label">

                            <ShieldCheck size={18} />

                            Blockchain Access Control

                        </div>

                    </div>

                </section>

                <section
                    className="landing-features"
                    id="features"
                >

                    <div className="landing-heading">

                        <span>SECURITY ARCHITECTURE</span>

                        <h2>
                            Built around examination security
                        </h2>

                    </div>

                    <div className="landing-feature-grid">

                        {features.map(feature => {

                            const Icon = feature.icon;

                            return (

                                <article
                                    className="landing-feature-card"
                                    key={feature.title}
                                >

                                    <div className="feature-icon">
                                        <Icon size={25} />
                                    </div>

                                    <h3>{feature.title}</h3>

                                    <p>
                                        {feature.description}
                                    </p>

                                </article>

                            );

                        })}

                    </div>

                </section>

                <section
                    className="landing-workflow"
                    id="workflow"
                >

                    <div className="landing-heading">

                        <span>EXAMINATION WORKFLOW</span>

                        <h2>How ExamSecure works</h2>

                    </div>

                    <div className="workflow-grid">

                        {[
                            ['01', 'Create Paper',
                                'Examiner prepares the question paper.'],

                            ['02', 'Secure Storage',
                                'Encryption and IPFS storage through the security module.'],

                            ['03', 'Committee Approval',
                                'Authorized members approve the paper record.'],

                            ['04', 'Schedule & Release',
                                'Administrator schedules release and the officer releases it after the set time.']

                        ].map(([number, title, description]) => (

                            <article
                                className="workflow-card"
                                key={number}
                            >

                                <span>{number}</span>

                                <h3>{title}</h3>

                                <p>{description}</p>

                            </article>

                        ))}

                    </div>

                </section>

                <div className="prototype-note">

                    College project prototype — encrypted
                    submission and secure paper retrieval
                    are awaiting backend integration.

                </div>

            </main>

            <footer className="landing-footer">

                <div>

                    <ShieldCheck size={22} />

                    <strong>ExamSecure</strong>

                </div>

                <p>
                    Blockchain-Based Exam Paper
                    Leakage Prevention System
                </p>

                <small>
                    Final Year B.Tech Major Project
                </small>

            </footer>

        </div>
    );
}

export default App;