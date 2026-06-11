import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, query, where, getDocs, doc, runTransaction, arrayRemove, orderBy } from 'firebase/firestore';
import styles from './MyBookings.module.css';
import ConfirmationModal from './ConfirmationModal';
import { toZonedTime } from 'date-fns-tz';

const MyBookings = ({ bookings, onBookingUpdate }) => {
    const [detailedBookings, setDetailedBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [confirmModal, setConfirmModal] = useState({ isOpen: false, data: null, message: '' });
    const [currentUser, setCurrentUser] = useState(auth.currentUser);
    const timeZone = 'Europe/Istanbul';

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            setCurrentUser(user);
        });
        return () => unsubscribe();
    }, []);

    useEffect(() => {
        const processBookingDetails = async () => {
            if (!bookings) {
                setLoading(false);
                return;
            }
            setLoading(true);
            try {
                if (bookings.length === 0) {
                    setDetailedBookings([]);
                    setLoading(false);
                    return;
                }
                const validBookings = bookings.filter(booking => booking.classId);
                if (validBookings.length === 0) {
                    setDetailedBookings([]);
                    setLoading(false);
                    return;
                }
                
                const classIds = [...new Set(validBookings.map(b => b.classId))];
                const classesQuery = query(collection(db, 'classes'), where('__name__', 'in', classIds));
                const classesSnapshot = await getDocs(classesQuery);
                
                const classesData = {};
                classesSnapshot.forEach(doc => { classesData[doc.id] = { id: doc.id, ...doc.data() }; });

                const bookingsWithDetails = validBookings.map(booking => ({
                    ...booking,
                    classDetails: classesData[booking.classId] || null
                })).filter(b => b.classDetails);

                setDetailedBookings(bookingsWithDetails);
            } catch (error) {
                console.error("Ders detayları işlenirken hata oluştu: ", error);
            } finally {
                setLoading(false);
            }
        };

        processBookingDetails();
    }, [bookings]);

    const handleCancelRequest = (bookingData) => {
        setConfirmModal({ 
            isOpen: true, 
            data: bookingData, 
            message: 'Bu rezervasyonu iptal etmek istediğinize emin misiniz? Ders hakkınız iade edilecektir.' 
        });
    };

    const handleCancelConfirm = async () => {
        const bookingData = confirmModal.data;
        if (!bookingData || !currentUser) return;

        try {
            await runTransaction(db, async (transaction) => {
                const bookingDocRef = doc(db, 'bookings', bookingData.id);
                const classDocRef = doc(db, 'classes', bookingData.classId);
                const userDocRef = doc(db, 'users', currentUser.uid);

                const classDoc = await transaction.get(classDocRef);
                const userDoc = await transaction.get(userDocRef);

                if (!classDoc.exists() || !userDoc.exists()) {
                    throw new Error("Gerekli bilgiler bulunamadı.");
                }
                
                const classTime = classDoc.data().classDateTime.toDate();
                const nowInTurkey = toZonedTime(new Date(), timeZone);

                if (((classTime.getTime() - nowInTurkey.getTime()) / (1000 * 60 * 60)) < 6) {
                    throw new Error("Derse 6 saatten az bir süre kaldığı için iptal işlemi yapılamaz.");
                }
                
                const userData = userDoc.data();
                const packages = userData.packages || [];
                const packageIndex = packages.findIndex(p => p && p.id === bookingData.packageId);
                
                if (packageIndex !== -1) {
                    packages[packageIndex].classesRemaining += 1;
                    transaction.update(userDocRef, { packages: packages });
                } else {
                    throw new Error("İade edilecek paket bulunamadı.");
                }

                transaction.update(bookingDocRef, { status: 'cancelled' });
                transaction.update(classDocRef, { attendees: arrayRemove(currentUser.uid) });
            });

            alert("Rezervasyon başarıyla iptal edildi.");
            if (onBookingUpdate) onBookingUpdate();
        } catch (error) {
            alert(`Hata: ${error.message}`);
        }
        setConfirmModal({ isOpen: false, data: null, message: '' });
    };

    if (loading) return <p>Rezervasyonlar yükleniyor...</p>;

    const nowInTurkey = toZonedTime(new Date(), timeZone);
    const upcomingBookings = detailedBookings.filter(b => b.status === 'active' && b.classDetails.classDateTime.toDate() > nowInTurkey);
    const pastBookings = detailedBookings.filter(b => b.status !== 'active' || b.classDetails.classDateTime.toDate() <= nowInTurkey);

    return (
        <div className={styles.container}>
            {confirmModal.isOpen && <ConfirmationModal message={confirmModal.message} onConfirm={handleCancelConfirm} onCancel={() => setConfirmModal({ isOpen: false, data: null, message: '' })} confirmText="Evet, Onayla" />}
            <div className={styles.section}>
                <h2>Yaklaşan Rezervasyonlar</h2>
                {upcomingBookings.length > 0 ? (
                    upcomingBookings.map(booking => (
                        <div key={booking.id} className={styles.bookingCard}>
                            <div className={styles.cardContent}><strong>{booking.classDetails.title}</strong><span>{booking.classDetails.classDateTime.toDate().toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' })}</span></div>
                            <button onClick={() => handleCancelRequest(booking)} className={styles.cancelButton}>İptal Et</button>
                        </div>
                    ))
                ) : <p>Yaklaşan rezervasyonunuz bulunmamaktadır.</p>}
            </div>
            <div className={styles.section}>
                <h2>Geçmiş Rezervasyonlar</h2>
                {pastBookings.length > 0 ? (
                    pastBookings.map(booking => (
                        <div key={booking.id} className={`${styles.bookingCard} ${styles.pastCard}`}>
                            <div className={styles.cardContent}><strong>{booking.classDetails.title}</strong><span>{booking.classDetails.classDateTime.toDate().toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' })}</span></div>
                            <span className={`${styles.statusBadge} ${booking.status === 'cancelled' ? styles.cancelled : styles.completed}`}>
                                {booking.status === 'cancelled' ? 'İptal Edildi' : 'Tamamlandı'}
                            </span>
                        </div>
                    ))
                ) : <p>Geçmiş rezervasyonunuz bulunmamaktadır.</p>}
            </div>
        </div>
    );
};

export default MyBookings;