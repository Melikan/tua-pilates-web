import React, { useState } from 'react';
import styles from './UserDashboard.module.css';
import SchedulePage from './SchedulePage';
import MyBookings from './MyBookings';
import { toZonedTime } from 'date-fns-tz';

const UserDashboard = ({ user, userData, bookings, onDataRefresh, onShowNotification }) => {
    const [view, setView] = useState('overview');
    const timeZone = 'Europe/Istanbul';
    const nowInTurkey = toZonedTime(new Date(), timeZone);
    const userPackages = userData.packages || [];
    
    const activePackages = userPackages
        .filter(p => p.expiryDate && p.expiryDate.toDate() > nowInTurkey && p.classesRemaining > 0)
        .sort((a, b) => a.expiryDate.seconds - b.expiryDate.seconds);
    
    const totalClasses = activePackages.reduce((sum, p) => sum + p.classesRemaining, 0);
    const nextExpiry = activePackages.length > 0 ? activePackages[0].expiryDate : null;

    return (
        <div>
            {/* Şifre Değiştirme Modal'ı ve state'i buradan kaldırıldı */}
            
            <div className={styles.userNav}>
                <button onClick={() => setView('overview')} className={view === 'overview' ? styles.active : ''}>Panelim</button>
                <button onClick={() => setView('schedule')} className={view === 'schedule' ? styles.active : ''}>Ders Programı</button>
                <button onClick={() => setView('bookings')} className={view === 'bookings' ? styles.active : ''}>Rezervasyonlarım</button>
            </div>
            
            <div className={styles.content}>
                {view === 'overview' && (
                    <>
                        <h1>Hoş Geldin, {userData?.fullName || 'Üye'}!</h1>
                        <p>Kullanıcı paneline hoş geldin. Buradan derslerini ve üyelik bilgilerini yönetebilirsin.</p>
                        
                        {/* Şifre Değiştir Butonu buradan kaldırıldı */}

                        <div className={styles.widgets}>
                            <div className={styles.widget}>
                                <h2>Toplam Kalan Ders</h2>
                                <div className={styles.widgetValue}>{totalClasses}</div>
                            </div>
                            <div className={styles.widget}>
                                <h2>En Yakın Paket Bitişi</h2>
                                <div className={styles.widgetValue}>
                                    {nextExpiry ? new Date(nextExpiry.seconds * 1000).toLocaleDateString('tr-TR') : '-'}
                                </div>
                            </div>
                        </div>
                        <div className={styles.scheduleCta} onClick={() => setView('schedule')}>
                            <h2 className={styles.ctaTitle}>Yeni Bir Derse Hazır Mısın?</h2>
                            <p className={styles.ctaSubtitle}>Güncel ders programını görüntüle ve yerini ayırt.</p>
                            <span className={styles.ctaButton}>Programı Görüntüle &rarr;</span>
                        </div>
                    </>
                )}
                
                {view === 'schedule' && <SchedulePage user={user} bookings={bookings} onBookingUpdate={onDataRefresh} onShowNotification={onShowNotification} />}
                {view === 'bookings' && <MyBookings user={user} bookings={bookings} onBookingUpdate={onDataRefresh} />}
            </div>
        </div>
    );
};

export default UserDashboard;