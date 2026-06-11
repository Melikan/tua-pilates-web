import React, { useState, useEffect, useCallback } from 'react';
import { auth, db } from '../firebase';
import { signOut, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import styles from './Dashboard.module.css';
import AdminDashboard from './AdminDashboard';
import UserDashboard from './UserDashboard';
import InstructorDashboard from './InstructorDashboard';
import ConfirmationModal from './ConfirmationModal';
import ChangePasswordModal from './ChangePasswordModal';

const Dashboard = ({ onShowNotification }) => {
    const [userAuth, setUserAuth] = useState(auth.currentUser);
    const [userData, setUserData] = useState(null);
    const [userBookings, setUserBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [confirmLogoutModal, setConfirmLogoutModal] = useState(false);
    const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, user => {
            setUserAuth(user);
        });
        return () => unsubscribe();
    }, []);
    
    const refreshAllData = useCallback(async () => {
        if (!userAuth) {
            setLoading(false);
            return;
        }
        try {
            const userDocRef = doc(db, 'users', userAuth.uid);
            const bookingsQuery = query(collection(db, 'bookings'), where("userId", "==", userAuth.uid));

            const [userDoc, bookingsSnapshot] = await Promise.all([
                getDoc(userDocRef),
                getDocs(bookingsQuery)
            ]);
            
            if (userDoc.exists()) {
                setUserData({ id: userAuth.uid, ...userDoc.data() });
            } else {
                setUserData(null);
            }

            const bookingsList = bookingsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setUserBookings(bookingsList);

        } catch (error) {
            console.error("Dashboard veri çekme hatası:", error);
            onShowNotification("Veriler yüklenirken bir hata oluştu.", "error");
        } finally {
            setLoading(false);
        }
    }, [userAuth, onShowNotification]);

    useEffect(() => {
        setLoading(true);
        refreshAllData();
    }, [refreshAllData]);

    const handleLogoutRequest = () => {
        setConfirmLogoutModal(true);
    };
    
    const handleLogoutConfirm = async () => {
        await signOut(auth);
        setConfirmLogoutModal(false);
    };

    if (loading) {
        return <div className={styles.loading}>Yükleniyor...</div>;
    }

    if (!userData) {
        return (
            <div className={styles.dashboard}>
                <nav className={styles.navbar}>
                    <span className={styles.logo}>Tua Pilates Studio</span>
                    <button onClick={handleLogoutRequest} className={styles.logoutButton}>Çıkış Yap</button>
                </nav>
                <main className={styles.mainContent} style={{ textAlign: 'center' }}>
                    <h2>Kullanıcı bilgileri bulunamadı.</h2>
                    <p>Bu durum genellikle yeni bir üye kaydolduktan hemen sonra olur ve bir sayfayı yenilemekle düzelir. Sorun devam ederse lütfen yönetici ile iletişime geçin.</p>
                </main>
            </div>
        );
    }

    const renderDashboard = () => {
        // 1. Öncelik: Kullanıcı admin mi?
        if (userData.isAdmin) {
            return <AdminDashboard currentUser={userData} onShowNotification={onShowNotification} />;
        }
        // 2. Öncelik: Kullanıcı eğitmen mi?
        if (userData.role === 'instructor') {
            return <InstructorDashboard user={userAuth} userData={userData} onDataRefresh={refreshAllData} onShowNotification={onShowNotification} />;
        }
        // 3. Hiçbiri değilse, normal üyedir.
        return <UserDashboard user={userAuth} userData={userData} bookings={userBookings} onDataRefresh={refreshAllData} onShowNotification={onShowNotification} />;
    };

    return (
        <div className={styles.dashboard}>
            {confirmLogoutModal && (
                <ConfirmationModal 
                    message="Çıkış yapmak istediğinize emin misiniz?"
                    onConfirm={handleLogoutConfirm}
                    onCancel={() => setConfirmLogoutModal(false)}
                    confirmText="Evet, Çıkış Yap"
                />
            )}
            {isPasswordModalOpen && <ChangePasswordModal onClose={() => setIsPasswordModalOpen(false)} onShowNotification={onShowNotification} />}

            <nav className={styles.navbar}>
                <a href="#!" onClick={(e) => { e.preventDefault(); window.location.reload(); }} className={styles.logo}>
                    <img src="/logo.png" alt="Tua Pilates Logo" className={styles.logoImage} />
                    Tua Pilates Studio
                </a>
                <div className={styles.navActions}>
                    <button onClick={() => setIsPasswordModalOpen(true)} className={styles.changePasswordNavButton}>Şifre Değiştir</button>
                    <button onClick={handleLogoutRequest} className={styles.logoutButton}>Çıkış Yap</button>
                </div>
            </nav>
            <main className={styles.mainContent}>
                {renderDashboard()}
            </main>
        </div>
    );
};

export default Dashboard;
