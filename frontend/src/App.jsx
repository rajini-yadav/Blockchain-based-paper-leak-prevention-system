import Dashboard from './pages/Dashboard';
import { useState, useEffect, useRef } from 'react';
import { getUserRoles } from './services/blockchain';

function App() {

    const [account, setAccount] = useState('');
    const [roles, setRoles] = useState([]);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const requestId = useRef(0);

    async function connectWallet() {

        const id = ++requestId.current;

        setError('');
        setAccount('');
        setRoles([]);
        setLoading(true);

        try {

            if (!window.ethereum) {
                throw new Error('Please install MetaMask');
            }

            const accounts = await window.ethereum.request({
                method: 'eth_requestAccounts'
            });

            if (!accounts.length) {
                throw new Error('No wallet connected');
            }

            const address = accounts[0];

            const userRoles = await getUserRoles(address);

            if (id === requestId.current) {
                setAccount(address);
                setRoles(userRoles);
            }

        } catch (err) {

            if (id === requestId.current) {
                setError(err.message);
            }

        } finally {

            if (id === requestId.current) {
                setLoading(false);
            }
        }
    }

    useEffect(() => {

        const ethereum = window.ethereum;

        if (!ethereum) return;

        function resetWallet() {

            requestId.current++;

            setAccount('');
            setRoles([]);
            setLoading(false);
            setError('Wallet changed. Please reconnect.');
        }

        ethereum.on('accountsChanged', resetWallet);
        ethereum.on('chainChanged', resetWallet);

        return () => {

            requestId.current++;

            ethereum.removeListener(
                'accountsChanged',
                resetWallet
            );

            ethereum.removeListener(
                'chainChanged',
                resetWallet
            );
        };

    }, []);

    // Display dashboard for authorized users
    if (account && roles.length > 0) {

        return (
            <Dashboard
                key={account}
                account={account}
                roles={roles}
            />
        );
    }

    // Display homepage for disconnected
    // or unauthorized users
    return (
        <div>

            <h1>ExamSecure</h1>

            <h2>
                Blockchain-Based Exam Paper
                Leakage Prevention System
            </h2>

            <p>Secure. Encrypted. Verified.</p>

            <button
                onClick={connectWallet}
                disabled={loading}
            >
                {loading
                    ? 'Connecting...'
                    : account
                        ? 'Wallet Connected'
                        : 'Connect MetaMask'}
            </button>

            {account && (
                <div>

                    <h3>Wallet connected successfully</h3>

                    <p>{account}</p>

                    <p>Network: Hardhat Local</p>

                    <h3>
                        Role: {
                            roles.length
                                ? roles.join(', ')
                                : 'Unauthorized User'
                        }
                    </h3>

                    {roles.length === 0 && (
                        <p style={{ color: 'red' }}>
                            You do not have permission
                            to access this system.
                        </p>
                    )}

                </div>
            )}

            {error && (
                <p style={{ color: 'red' }}>
                    {error}
                </p>
            )}

        </div>
    );
}

export default App;