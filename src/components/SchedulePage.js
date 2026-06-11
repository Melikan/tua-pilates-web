import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, getDocs, query, orderBy, where, doc, runTransaction, Timestamp, arrayUnion } from 'firebase/firestore';
import styles from './SchedulePage.module.css';
import { toZonedTime } from 'date-fns-tz';

const SchedulePage = ({ bookings, onBookingUpdate, onShowNotification, onNavigate }) => {
    const [classes, setClasses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [bookingStatus, setBookingStatus] = useState({});
    const [currentUser, setCurrentUser] = useState(null);
    const [selectedBranch, setSelectedBranch] = useState('Konyaaltı');
    const [selectedDate, setSelectedDate] = useState('');
    const timeZone = 'Europe/Istanbul';

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (user) {
                setCurrentUser(user);
            } else {
                setCurrentUser(null);
            }
        });
        return () => unsubscribe();
    }, []);

    useEffect(() => {
        const fetchClasses = async () => {
            setLoading(true);
            try {
                const classesCollection = collection(db, 'classes');
                let q;
                const nowInTurkey = toZonedTime(new Date(), timeZone);

                if (selectedDate) {
                    const startOfDay = new Date(selectedDate + 'T00:00:00');
                    const endOfDay = new Date(selectedDate + 'T23:59:59');
                    
                    q = query(
                        classesCollection,
                        where("branch", "==", selectedBranch),
                        where("classDateTime", ">=", startOfDay),
                        where("classDateTime", "<=", endOfDay),
                        orderBy("classDateTime", "asc")
                    );
                } else {
                    q = query(
                        classesCollection,
                        where("branch", "==", selectedBranch),
                        where("classDateTime", ">", nowInTurkey),
                        orderBy("classDateTime", "asc")
                    );
                }
                const classSnapshot = await getDocs(q);
                const classList = classSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setClasses(classList);
            } catch (error) {
                console.error("Dersler çekilirken hata oluştu: ", error);
            }
            setLoading(false);
        };
        fetchClasses();
    }, [selectedBranch, selectedDate]);

    const handleBooking = async (classId) => {
        // --- KONTROL GÜNCELLENDİ ---
        if (!currentUser) { 
            onShowNotification('Rezervasyon yapmak için giriş yapmalısınız.', 'error');
            return;
        }
        const userId = currentUser.uid;
        // -------------------------

        setBookingStatus(prev => ({ ...prev, [classId]: 'booking' }));
        try {
            await runTransaction(db, async (transaction) => {
                const userDocRef = doc(db, 'users', userId);
                const classDocRef = doc(db, 'classes', classId);
                const userDoc = await transaction.get(userDocRef);
                const classDoc = await transaction.get(classDocRef);
                if (!userDoc.exists() || !classDoc.exists()) throw new Error("Kullanıcı veya ders bulunamadı!");
                
                const userData = userDoc.data();
                const classData = classDoc.data();
                const currentAttendees = Array.isArray(classData.attendees) ? classData.attendees : [];

                if (currentAttendees.includes(userId)) {
                    throw new Error("Bu derse zaten kayıtlısınız.");
                }

                const packages = userData.packages || [];
                const nowInTurkey = toZonedTime(new Date(), timeZone);
                const activePackages = packages
                    .filter(p => p.expiryDate.toDate() > nowInTurkey && p.classesRemaining > 0)
                    .sort((a, b) => a.expiryDate.seconds - b.expiryDate.seconds);
                
                if (activePackages.length === 0) throw new Error("Rezervasyon yapmak için yeterli ders hakkınız bulunmamaktadır.");
                if (currentAttendees.length >= classData.capacity) throw new Error("Bu dersin kontenjanı dolu.");
                
                const packageToUse = activePackages[0];
                const packageIndex = packages.findIndex(p => p.id === packageToUse.id);
                packages[packageIndex].classesRemaining -= 1;
                
                transaction.update(userDocRef, { packages: packages });
                transaction.update(classDocRef, { attendees: arrayUnion(userId) });
                
                const newBookingRef = doc(collection(db, 'bookings'));
                transaction.set(newBookingRef, { userId: userId, classId: classId, bookingDate: Timestamp.now(), status: 'active', packageId: packageToUse.id });
            });
            if (onShowNotification) onShowNotification('Rezervasyon başarıyla yapıldı!', 'success');
            if (onBookingUpdate) onBookingUpdate();
        } catch (error) {
            if (onShowNotification) onShowNotification(error.message, 'error');
            setBookingStatus(prev => ({ ...prev, [classId]: false }));
        }
    };
    
    const formatDateForInput = (date) => {
        const d = new Date(date);
        let month = '' + (d.getMonth() + 1);
        let day = '' + d.getDate();
        const year = d.getFullYear();
        if (month.length < 2) month = '0' + month;
        if (day.length < 2) day = '0' + day;
        return [year, month, day].join('-');
    };

    if (loading) return <div className={styles.loading}>Ders Programı Yükleniyor...</div>;

    return (
        <div className={styles.pageContainer}>
             {onNavigate && (
                <div className={styles.backButtonContainer}>
                    <button onClick={() => onNavigate('landing')} className={styles.backButton}>
                        &larr; Ana Sayfaya Dön
                    </button>
                </div>
            )}
            <div className={styles.header}>
                <h1>Ders Programı</h1>
                <p>Size uygun dersi seçin ve yerinizi ayırtın.</p>
                <div className={styles.filtersContainer}>
                    <div className={styles.branchSelector}>
                        <button onClick={() => setSelectedBranch('Konyaaltı')} className={selectedBranch === 'Konyaaltı' ? styles.activeBranchButton : styles.branchButton}>Konyaaltı</button>
                        <button onClick={() => setSelectedBranch('Kültür')} className={selectedBranch === 'Kültür' ? styles.activeBranchButton : styles.branchButton}>Kültür</button>
                    </div>
                    <div className={styles.dateInputWrapper}>
                        <input 
                            type="date" 
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                            min={formatDateForInput(new Date())}
                        />
                        {selectedDate && <span onClick={() => setSelectedDate('')} className={styles.clearDateButton}>&times;</span>}
                    </div>
                </div>
            </div>
            <div className={styles.classList}>
                {classes.length > 0 ? (
                    classes.map(cls => {
                        const isFull = (cls.attendees?.length || 0) >= cls.capacity;
                        const isBooked = currentUser && bookings.some(b => b.classId === cls.id && b.status === 'active');
                        const isBooking = bookingStatus[cls.id] === 'booking';
                        return (
                            <div key={cls.id} className={`${styles.classCard} ${isFull || isBooked ? styles.disabledCard : ''}`}>
                                <div className={styles.cardHeader}><h2>{cls.title}</h2><span className={styles.instructor}>{cls.instructorName}</span></div>
                                <div className={styles.cardBody}><p><strong>Tarih:</strong> {cls.classDateTime.toDate().toLocaleDateString('tr-TR')}</p><p><strong>Saat:</strong> {cls.classDateTime.toDate().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</p><p><strong>Süre:</strong> {cls.duration} dakika</p></div>
                                <div className={styles.cardFooter}><span className={styles.availability}>Kalan Yer: {cls.capacity - (cls.attendees?.length || 0)}</span><button onClick={() => handleBooking(cls.id)} className={styles.bookButton} disabled={isFull || isBooked || isBooking}>{isBooking ? 'İşleniyor...' : isBooked ? 'Kayıtlı' : isFull ? 'Kontenjan Dolu' : 'Rezervasyon Yap'}</button></div>
                            </div>
                        );
                    })
                ) : (
                    <p className={styles.noClassesText}>
                        <strong>{selectedBranch}</strong> şubesinde seçili kriterlere uygun ders bulunmamaktadır.
                    </p>
                )}
            </div>
        </div>
    );
};

export default SchedulePage;