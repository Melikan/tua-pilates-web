import React, { useState, useEffect, useCallback } from 'react';
import { auth } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';

import LandingPage from './components/LandingPage';
import AuthPage from './components/AuthPage';
import Dashboard from './components/Dashboard';
import SchedulePage from './components/SchedulePage';
import Notification from './components/Notification';
import PrivacyPolicy from './components/PrivacyPolicy';

function App() {
    const [currentPage, setCurrentPage] = useState('landing');
    const [notification, setNotification] = useState({ message: '', type: '' });
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
            if (!currentUser) {
                setCurrentPage('landing');
            }
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const showNotification = useCallback((message, type) => {
        setNotification({ message, type });
    }, []);

    const navigateTo = useCallback((page) => {
        setCurrentPage(page);
    }, []);

    if (loading) {
        return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>Yükleniyor...</div>;
    }

    if (user) {
        return (
            <div>
                <Notification
                    message={notification.message}
                    type={notification.type}
                    onClose={() => setNotification({ message: '', type: '' })}
                />
                <Dashboard onShowNotification={showNotification} />
            </div>
        );
    }

    return (
        <div>
            <Notification
                message={notification.message}
                type={notification.type}
                onClose={() => setNotification({ message: '', type: '' })}
            />
            {currentPage === 'landing' && <LandingPage onNavigate={navigateTo} />}
            {currentPage === 'auth' && <AuthPage onNavigate={navigateTo} onShowNotification={showNotification} />}
            {currentPage === 'schedule' && <SchedulePage bookings={[]} onNavigate={navigateTo} onShowNotification={showNotification} />}
            {currentPage === 'privacy' && <PrivacyPolicy onNavigate={navigateTo} />}
        </div>
    );
}

export default App;
