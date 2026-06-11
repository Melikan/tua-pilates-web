// src/components/AdminBulkBooking.js

import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../firebase';
import { 
    collection, getDocs, doc, getDoc, query, where, Timestamp, 
    writeBatch, arrayUnion, orderBy
} from 'firebase/firestore';
import Select from 'react-select'; // Arama özelliği için kütüphaneyi import ediyoruz
import styles from './AdminBulkBooking.module.css';

const AdminBulkBooking = () => {
    // State'ler
    const [allUsers, setAllUsers] = useState([]);
    const [selectedUser, setSelectedUser] = useState(null); // Obje tutacak: { value, label }
    const [selectedUserData, setSelectedUserData] = useState(null);
    const [selectedPackageId, setSelectedPackageId] = useState('');
    
    const [allClasses, setAllClasses] = useState([]);
    const [filterDate, setFilterDate] = useState(''); // Dersleri filtrelemek için tarih
    const [startClassId, setStartClassId] = useState('');
    const [repeatCount, setRepeatCount] = useState(1);
    
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState(null);

    // Component yüklendiğinde kullanıcıları ve dersleri tek seferde çekelim
    useEffect(() => {
        const fetchData = async () => {
            const usersSnapshot = await getDocs(collection(db, 'users'));
            setAllUsers(usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));

            const classesQuery = query(
                collection(db, 'classes'),
                where("classDateTime", ">", Timestamp.now()),
                orderBy("classDateTime", "asc")
            );
            const classesSnapshot = await getDocs(classesQuery);
            setAllClasses(classesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        };
        fetchData();
    }, []);

    // Bir kullanıcı seçildiğinde verilerini çeken hook
    useEffect(() => {
        if (!selectedUser) {
            setSelectedUserData(null);
            setSelectedPackageId('');
            setMessage(null);
            return;
        }
        const fetchUserData = async () => {
            const userDoc = await getDoc(doc(db, 'users', selectedUser.value)); // .value ile ID'yi alıyoruz
            if (userDoc.exists()) {
                setSelectedUserData({ id: userDoc.id, ...userDoc.data() });
            }
        };
        fetchUserData();
    }, [selectedUser]);

    // react-select için kullanıcı listesini uygun formata çeviriyoruz
    const userOptions = useMemo(() => 
        allUsers.map(user => ({
            value: user.id,
            label: `${user.fullName} (${user.email})`
        })), [allUsers]);

    // Seçilen tarihe göre dersleri filtreliyoruz
    const filteredClassesByDate = useMemo(() => {
        if (!filterDate) return [];
        const selected = new Date(filterDate + 'T00:00:00');
        return allClasses.filter(cls => {
            const classDate = cls.classDateTime.toDate();
            return classDate.getFullYear() === selected.getFullYear() &&
                   classDate.getMonth() === selected.getMonth() &&
                   classDate.getDate() === selected.getDate();
        });
    }, [filterDate, allClasses]);

    // Ana işlem fonksiyonu
    const handleBulkBooking = async () => {
        setMessage(null);
        
        const currentUserId = selectedUser ? selectedUser.value : null;
        const selectedPackage = activePackages.find(p => p.id === selectedPackageId);

        if (!currentUserId || !selectedPackage || !startClassId || repeatCount < 1) {
            setMessage({ text: 'Hata: Lütfen tüm alanları eksiksiz doldurun.', type: 'error' });
            return;
        }
        if (repeatCount > selectedPackage.classesRemaining) {
            setMessage({ text: `Hata: Tekrar sayısı (${repeatCount}), paketin kalan hakkından (${selectedPackage.classesRemaining}) fazla olamaz.`, type: 'error' });
            return;
        }

        if (!window.confirm(`${selectedUserData.fullName} için ${repeatCount} haftalık toplu rezervasyon oluşturulacak. Bu işlem paketten ${repeatCount} ders hakkı düşecektir. Onaylıyor musunuz?`)) {
            return;
        }

        setLoading(true);
        setMessage({ text: 'İşlem başlatıldı, lütfen bekleyin...', type: '' });

        try {
            // FAZ 1: DOĞRULAMA
            setMessage({ text: 'Gelecekteki dersler kontrol ediliyor...', type: '' });
            const startClassDoc = await getDoc(doc(db, 'classes', startClassId));
            if (!startClassDoc.exists()) throw new Error("Başlangıç dersi bulunamadı!");

            const classesToBookDocs = [startClassDoc];
            let lastClassDate = startClassDoc.data().classDateTime.toDate();

            for (let i = 1; i < repeatCount; i++) {
                const nextClassDate = new Date(lastClassDate.getTime());
                nextClassDate.setDate(nextClassDate.getDate() + 7);

                const q = query(
                    collection(db, 'classes'),
                    where("branch", "==", startClassDoc.data().branch),
                    where("classDateTime", "==", Timestamp.fromDate(nextClassDate))
                );
                const nextClassSnapshot = await getDocs(q);
                
                if (nextClassSnapshot.empty) {
                    throw new Error(`${nextClassDate.toLocaleDateString('tr-TR')} tarihinde eşleşen ders bulunamadı. Lütfen önce o haftanın dersini oluşturun.`);
                }
                
                const nextClassDoc = nextClassSnapshot.docs[0];
                classesToBookDocs.push(nextClassDoc);
                lastClassDate = nextClassDate;
            }

            for (const classDoc of classesToBookDocs) {
                const classData = classDoc.data();
                const attendees = classData.attendees || [];
                if (attendees.length >= classData.capacity) {
                    throw new Error(`${classData.classDateTime.toDate().toLocaleString('tr-TR')} dersinin kontenjanı dolu.`);
                }
                if (attendees.includes(currentUserId)) {
                    throw new Error(`Kullanıcı zaten ${classData.classDateTime.toDate().toLocaleString('tr-TR')} dersine kayıtlı.`);
                }
            }
            
            // FAZ 2: YAZMA
            setMessage({ text: 'Tüm kontroller başarılı. Rezervasyonlar oluşturuluyor...', type: '' });
            const batch = writeBatch(db);

            for (const classDoc of classesToBookDocs) {
                const classDocRef = doc(db, 'classes', classDoc.id);
                const newBookingRef = doc(collection(db, 'bookings'));
                
                batch.set(newBookingRef, {
                    userId: currentUserId,
                    classId: classDoc.id,
                    packageId: selectedPackageId,
                    bookingDate: Timestamp.now(),
                    status: 'active'
                });

                batch.update(classDocRef, {
                    attendees: arrayUnion(currentUserId)
                });
            }

            const userDocRef = doc(db, 'users', currentUserId);
            const updatedPackages = selectedUserData.packages.map(p => {
                if (p.id === selectedPackageId) {
                    return { ...p, classesRemaining: p.classesRemaining - repeatCount };
                }
                return p;
            });
            batch.update(userDocRef, { packages: updatedPackages });
            
            await batch.commit();

            setMessage({ text: 'Toplu rezervasyon başarıyla tamamlandı!', type: 'success' });
            // Formu temizle
            setSelectedUser(null);
            setSelectedPackageId('');
            setFilterDate('');
            setStartClassId('');
            setRepeatCount(1);
            setSelectedUserData(null);

        } catch (error) {
            console.error("Toplu rezervasyon hatası:", error);
            setMessage({ text: `Hata: ${error.message}`, type: 'error' });
        } finally {
            setLoading(false);
        }
    };

    const activePackages = selectedUserData?.packages?.filter(p => 
        p && p.classesRemaining > 0 && p.expiryDate && p.expiryDate.toDate() > new Date()
    ) || [];

    return (
        <div className={styles.container}>
            {/* <h2>Toplu Rezervasyon Oluşturma</h2> -- Bu başlık artık AdminDashboard.js'de var */}
            
            <div className={styles.formGroup}>
                <label>1. Kullanıcıyı Ara ve Seç</label>
                <Select
                    options={userOptions}
                    value={selectedUser}
                    onChange={setSelectedUser}
                    placeholder="Kullanıcı adı veya e-posta ile arayın..."
                    isClearable
                    isSearchable
                    noOptionsMessage={() => "Kullanıcı bulunamadı"}
                />
            </div>

            {selectedUserData && (
                <div className={styles.formGroup}>
                    <label>2. Kullanılacak Paketi Seçin</label>
                    <select value={selectedPackageId} onChange={(e) => setSelectedPackageId(e.target.value)} disabled={activePackages.length === 0}>
                        <option value="">{activePackages.length > 0 ? '-- Paket Seçin --' : 'Seçili kullanıcının aktif paketi yok'}</option>
                        {activePackages.map(pkg => (
                            <option key={pkg.id} value={pkg.id}>
                                {pkg.name || 'Paket'} - Kalan Hak: {pkg.classesRemaining}
                            </option>
                        ))}
                    </select>
                </div>
            )}

            <div className={styles.formGroup}>
                <label>3. Rezervasyon Başlangıç Tarihini Seçin</label>
                <input 
                    type="date"
                    value={filterDate}
                    onChange={(e) => {
                        setFilterDate(e.target.value);
                        setStartClassId(''); // Tarih değiştiğinde ders seçimini sıfırla
                    }}
                    min={new Date().toISOString().split("T")[0]}
                />
            </div>
            
            {filterDate && (
                <div className={styles.formGroup}>
                    <label>4. {new Date(filterDate).toLocaleDateString('tr-TR')} Tarihindeki Dersi Seçin</label>
                    <select value={startClassId} onChange={(e) => setStartClassId(e.target.value)} disabled={filteredClassesByDate.length === 0}>
                        <option value="">{filteredClassesByDate.length > 0 ? '-- Ders Seçin --' : 'Bu tarihte uygun ders bulunamadı'}</option>
                        {filteredClassesByDate.map(cls => (
                            <option key={cls.id} value={cls.id}>
                                {cls.title} - Saat: {cls.classDateTime.toDate().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })} ({cls.branch})
                            </option>
                        ))}
                    </select>
                </div>
            )}

            <div className={styles.formGroup}>
                <label>5. Bu dersten başlayarak kaç hafta rezervasyon yapılsın?</label>
                <input 
                    type="number"
                    min="1"
                    value={repeatCount}
                    onChange={(e) => setRepeatCount(Number(e.target.value))}
                />
            </div>
            
            <button onClick={handleBulkBooking} disabled={loading || !selectedUser || !selectedPackageId || !startClassId} className={styles.submitButton}>
                {loading ? 'İşleniyor...' : 'Toplu Rezervasyon Oluştur'}
            </button>

            {message && (
                <p className={`${styles.message} ${message.type === 'error' ? styles.error : message.type === 'success' ? styles.success : ''}`}>
                    {message.text}
                </p>
            )}
        </div>
    );
};

export default AdminBulkBooking;