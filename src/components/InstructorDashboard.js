import React, { useState, useEffect, useCallback } from 'react';
import { db } from '../firebase';
import { collection, getDocs, doc, query, where, orderBy, writeBatch, Timestamp, addDoc } from 'firebase/firestore';
import styles from './InstructorDashboard.module.css'; // Güncellenmiş CSS dosyasını kullanacak
import AttendeesModal from './AttendeesModal';
import ConfirmationModal from './ConfirmationModal';
import { toZonedTime } from 'date-fns-tz';

const InstructorDashboard = ({ user, userData, onShowNotification }) => {
    const [view, setView] = useState('myClasses');
    const [myClasses, setMyClasses] = useState([]);
    const [branches, setBranches] = useState([]);
    const [classTypes, setClassTypes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [attendeesModal, setAttendeesModal] = useState({ isOpen: false, classTitle: '', attendees: [], loading: false });
    const [confirmModal, setConfirmModal] = useState({ isOpen: false, data: null, type: '', message: '' });
    const timeZone = 'Europe/Istanbul';

    // Manuel Ders Oluşturucu State'leri
    const [manualClassTypeId, setManualClassTypeId] = useState('');
    const [manualClassDateTime, setManualClassDateTime] = useState('');
    const [manualDuration, setManualDuration] = useState(50);
    const [manualCapacity, setManualCapacity] = useState('');
    const [manualBranch, setManualBranch] = useState('');
    const [isCreatingManualClass, setIsCreatingManualClass] = useState(false);

    // Otomatik Ders Oluşturucu için State'ler
    const [generatorBranch, setGeneratorBranch] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [selectedDays, setSelectedDays] = useState({ 1: false, 2: false, 3: false, 4: false, 5: false, 6: false, 0: false });
    const [selectedClassTypes, setSelectedClassTypes] = useState({});
    const [classTimes, setClassTimes] = useState('10:00, 11:00, 12:30, 14:00, 15:00, 16:00, 17:00, 18:00, 19:00, 20:00');
    const [isGenerating, setIsGenerating] = useState(false);

    const fetchData = useCallback(async () => {
        if (!user || !user.uid) return;
        setLoading(true);
        try {
            const classesQuery = query(
                collection(db, 'classes'), 
                where("instructorId", "==", user.uid), 
                orderBy("classDateTime", "asc")
            );
            const branchesPromise = getDocs(query(collection(db, 'branches'), orderBy("name")));
            const classTypesPromise = getDocs(query(collection(db, 'classTypes'), orderBy("name")));

            const [classSnapshots, branchesSnapshot, classTypesSnapshot] = await Promise.all([
                getDocs(classesQuery), 
                branchesPromise, 
                classTypesPromise
            ]);

            setMyClasses(classSnapshots.docs.map(doc => ({ id: doc.id, ...doc.data() })));
            
            const branchesList = branchesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setBranches(branchesList);

            const classTypesList = classTypesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setClassTypes(classTypesList);

        } catch (error) {
            console.error("Eğitmen verileri çekilirken hata:", error);
            onShowNotification("Veriler yüklenirken bir hata oluştu. Lütfen Firebase Console'da gerekli veritabanı indeksini oluşturduğunuzdan emin olun.", "error");
        }
        setLoading(false);
    }, [user, onShowNotification]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    useEffect(() => {
        if (branches.length > 0) {
            if (!generatorBranch) setGeneratorBranch(branches[0].name);
            if (!manualBranch) setManualBranch(branches[0].name);
        }
        if (classTypes.length > 0 && !manualClassTypeId) {
            setManualClassTypeId(classTypes[0].id);
        }
    }, [branches, classTypes, generatorBranch, manualBranch, manualClassTypeId]);

    const handleViewAttendees = async (targetClass) => {
        setAttendeesModal({ isOpen: true, classTitle: targetClass.title, attendees: [], loading: true });
        if (!targetClass.attendees || targetClass.attendees.length === 0) {
            setAttendeesModal(prev => ({ ...prev, loading: false }));
            return;
        }
        try {
            const usersQuery = query(collection(db, 'users'), where('__name__', 'in', targetClass.attendees));
            const querySnapshot = await getDocs(usersQuery);
            const attendeesData = querySnapshot.docs.map(doc => ({ fullName: doc.data().fullName, phoneNumber: doc.data().phoneNumber || 'N/A' }));
            setAttendeesModal(prev => ({ ...prev, attendees: attendeesData, loading: false }));
        } catch (error) {
            setAttendeesModal({ isOpen: false, classTitle: '', attendees: [], loading: false });
            onShowNotification("Katılımcılar yüklenirken bir hata oluştu.", "error");
        }
    };

    const handleDayToggle = (day) => {
        setSelectedDays(prev => ({ ...prev, [day]: !prev[day] }));
    };

    const handleClassTypeToggle = (id) => {
        setSelectedClassTypes(prev => ({ ...prev, [id]: !prev[id] }));
    };

    const handleGeneratePreview = (e) => {
        e.preventDefault();
        const activeDays = Object.keys(selectedDays).filter(day => selectedDays[day]).map(Number);
        const activeClassTypes = Object.keys(selectedClassTypes).filter(id => selectedClassTypes[id]);
        const times = classTimes.split(',').map(t => t.trim()).filter(t => t);

        if (!startDate || !endDate) { onShowNotification('Lütfen başlangıç ve bitiş tarihi seçin.', 'error'); return; }
        if (activeDays.length === 0) { onShowNotification('Lütfen en az bir gün seçin.', 'error'); return; }
        if (activeClassTypes.length === 0) { onShowNotification('Lütfen en az bir ders tipi seçin.', 'error'); return; }
        if (times.length === 0) { onShowNotification('Lütfen en az bir saat girin.', 'error'); return; }

        const start = toZonedTime(new Date(startDate), timeZone);
        const end = toZonedTime(new Date(endDate), timeZone);
        end.setHours(23, 59, 59);

        let generated = [];
        let currentDate = new Date(start);

        while (currentDate <= end) {
            if (activeDays.includes(currentDate.getDay())) {
                times.forEach(time => {
                    const [hour, minute] = time.split(':');
                    activeClassTypes.forEach(typeId => {
                        const classType = classTypes.find(ct => ct.id === typeId);
                        if (classType) {
                            const classDateTime = new Date(currentDate);
                            classDateTime.setHours(Number(hour), Number(minute), 0, 0);
                            generated.push({
                                title: classType.name,
                                instructorId: user.uid,
                                instructorName: userData.fullName,
                                branch: generatorBranch,
                                capacity: classType.defaultCapacity,
                                duration: 45,
                                classDateTime: classDateTime,
                                attendees: []
                            });
                        }
                    });
                });
            }
            currentDate.setDate(currentDate.getDate() + 1);
        }
        setConfirmModal({ isOpen: true, type: 'createClassesPreview', data: generated, message: `${generated.length} adet ders oluşturulacak. Onaylıyor musunuz?` });
    };

    const handleCreateClassesFromPreview = async () => {
        const classesToCreate = confirmModal.data;
        if (!classesToCreate || classesToCreate.length === 0) return;
        
        setIsGenerating(true);
        try {
            const batch = writeBatch(db);
            classesToCreate.forEach(cls => {
                const newClassRef = doc(collection(db, 'classes'));
                batch.set(newClassRef, { ...cls, classDateTime: Timestamp.fromDate(cls.classDateTime) });
            });
            await batch.commit();
            await fetchData();
            onShowNotification(`${classesToCreate.length} ders başarıyla oluşturuldu!`, 'success');
            setView('myClasses');
        } catch (error) {
            console.error("Toplu ders oluşturulurken hata:", error);
            onShowNotification("Dersler oluşturulurken bir hata oluştu.", "error");
        } finally {
            setIsGenerating(false);
            setConfirmModal({ isOpen: false, data: null, type: '' });
        }
    };

    const handleManualCreateClass = async (e) => {
        e.preventDefault();
        setIsCreatingManualClass(true);
        
        const selectedClassType = classTypes.find(ct => ct.id === manualClassTypeId);

        const newClassData = { 
            title: selectedClassType.name, 
            instructorId: user.uid,
            instructorName: userData.fullName, 
            classDateTime: Timestamp.fromDate(new Date(manualClassDateTime)), 
            duration: Number(manualDuration), 
            capacity: Number(manualCapacity || selectedClassType.defaultCapacity), 
            attendees: [], 
            branch: manualBranch 
        };
        try {
            await addDoc(collection(db, 'classes'), newClassData);
            setManualClassDateTime('');
            await fetchData();
            onShowNotification('Ders başarıyla oluşturuldu!', 'success');
            setView('myClasses');
        } catch (error) {
            console.error("Ders oluşturulurken hata: ", error);
            onShowNotification("Ders oluşturulurken bir hata oluştu.", "error");
        } finally {
            setIsCreatingManualClass(false);
        }
    };

    const getConfirmAction = () => {
        if (confirmModal.type === 'createClassesPreview') {
            return handleCreateClassesFromPreview;
        }
    };

    const upcomingClasses = myClasses.filter(cls => {
        if (!cls.classDateTime) return false;
        const classEndTime = new Date(cls.classDateTime.seconds * 1000 + (cls.duration || 50) * 60000);
        return classEndTime >= toZonedTime(new Date(), timeZone);
    });

    return (
        <>
            {attendeesModal.isOpen && <AttendeesModal {...attendeesModal} onClose={() => setAttendeesModal({ isOpen: false, classTitle: '', attendees: [], loading: false })} />}
            {confirmModal.isOpen && <ConfirmationModal message={confirmModal.message} onConfirm={getConfirmAction()} onCancel={() => setConfirmModal({ isOpen: false, data: null, type: '' })} confirmText="Evet, Oluştur" />}
            
            <div>
                <div className={styles.instructorNav}>
                    <button onClick={() => setView('myClasses')} className={view === 'myClasses' ? styles.active : ''}>Derslerim</button>
                    <button onClick={() => setView('createClass')} className={view === 'createClass' ? styles.active : ''}>Yeni Ders Oluştur</button>
                </div>
                
                <div className={styles.content}>
                    {view === 'myClasses' && (
                        <div className={styles.module}>
                            <h2 className={styles.moduleTitle}>Yaklaşan Derslerim</h2>
                            <div className={styles.tableContainer}>
                                <table className={styles.table}>
                                    <thead>
                                        <tr>
                                            <th>Tarih</th>
                                            <th>Şube</th>
                                            <th>Ders</th>
                                            <th>Katılımcı Sayısı</th>
                                            <th>İşlemler</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {loading ? (
                                            <tr><td colSpan="5" style={{ textAlign: 'center' }}>Yükleniyor...</td></tr>
                                        ) : upcomingClasses.length > 0 ? (
                                            upcomingClasses.map(cls => (
                                                <tr key={cls.id}>
                                                    <td>{cls.classDateTime.toDate().toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' })}</td>
                                                    <td>{cls.branch}</td>
                                                    <td>{cls.title}</td>
                                                    <td>{cls.attendees?.length || 0} / {cls.capacity}</td>
                                                    <td>
                                                        <button onClick={() => handleViewAttendees(cls)} className={`${styles.actionButton} ${styles.viewButton}`}>
                                                            Katılımcıları Gör
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr><td colSpan="5" style={{ textAlign: 'center' }}>Yaklaşan dersiniz bulunmamaktadır.</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                    {view === 'createClass' && (
                        <div className={styles.createClassContainer}>
                            <div className={styles.module}>
                                <h2 className={styles.moduleTitle}>Otomatik Ders Oluşturucu</h2>
                                <form onSubmit={handleGeneratePreview} className={styles.classForm}>
                                    <div className={styles.formRow}>
                                        <div className={styles.formGroup}><label>Başlangıç Tarihi</label><input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} required /></div>
                                        <div className={styles.formGroup}><label>Bitiş Tarihi</label><input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} required /></div>
                                    </div>
                                    <div className={styles.formGroup}>
                                        <label>Uygulanacak Günler</label>
                                        <div className={styles.daySelector}>
                                            {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map((day, index) => {
                                                const dayIndex = (index + 1) % 7;
                                                return (
                                                    <label key={dayIndex} className={styles.dayCheckbox}>
                                                        <input type="checkbox" checked={selectedDays[dayIndex]} onChange={() => handleDayToggle(dayIndex)} />
                                                        <span>{day}</span>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    </div>
                                    <div className={styles.formRow}>
                                        <div className={styles.formGroup}><label>Şube</label><select value={generatorBranch} onChange={e => setGeneratorBranch(e.target.value)} required>{branches.map(b => <option key={b.id} value={b.name}>{b.name}</option>)}</select></div>
                                    </div>
                                    <div className={styles.formGroup}>
                                        <label>Uygulanacak Saatler (Virgülle ayırın)</label>
                                        <input type="text" value={classTimes} onChange={e => setClassTimes(e.target.value)} placeholder="Örn: 10:00, 18:00" required />
                                    </div>
                                    <div className={styles.formGroup}>
                                        <label>Oluşturulacak Ders Tipleri</label>
                                        <div className={styles.daySelector}>
                                            {classTypes.map(ct => (
                                                <label key={ct.id} className={styles.dayCheckbox}>
                                                    <input type="checkbox" checked={selectedClassTypes[ct.id] || false} onChange={() => handleClassTypeToggle(ct.id)} />
                                                    <span>{ct.name}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                    <button type="submit" className={styles.submitButton} disabled={isGenerating}>
                                        {isGenerating ? 'Oluşturuluyor...' : 'Dersleri Önizle ve Oluştur'}
                                    </button>
                                </form>
                            </div>
                             <div className={styles.module}>
                                <h2 className={styles.moduleTitle}>Manuel Yeni Ders Oluştur</h2>
                                <form onSubmit={handleManualCreateClass} className={styles.classForm}>
                                    <div className={styles.formRow}>
                                        <div className={styles.formGroup}><label>Şube</label>
                                            <select value={manualBranch} onChange={(e) => setManualBranch(e.target.value)} required>
                                                {branches.map(b => <option key={b.id} value={b.name}>{b.name}</option>)}
                                            </select>
                                        </div>
                                        <div className={styles.formGroup}><label>Ders Tipi</label>
                                            <select value={manualClassTypeId} onChange={(e) => setManualClassTypeId(e.target.value)} required>
                                                {classTypes.map(ct => <option key={ct.id} value={ct.id}>{ct.name}</option>)}
                                            </select>
                                        </div>
                                    </div>
                                    <div className={styles.formRow}>
                                        <div className={styles.formGroup}><label>Tarih ve Saat</label><input required type="datetime-local" value={manualClassDateTime} onChange={(e) => setManualClassDateTime(e.target.value)} /></div>
                                    </div>
                                    <div className={styles.formRow}>
                                        <div className={styles.formGroup}><label>Süre (dakika)</label><input required type="number" value={manualDuration} onChange={(e) => setManualDuration(e.target.value)} /></div>
                                        <div className={styles.formGroup}><label>Kontenjan</label><input type="number" value={manualCapacity} onChange={(e) => setManualCapacity(e.target.value)} placeholder={classTypes.find(ct => ct.id === manualClassTypeId)?.defaultCapacity || ''} /></div>
                                    </div>
                                    <button type="submit" className={styles.submitButton} disabled={isCreatingManualClass}>{isCreatingManualClass ? 'Oluşturuluyor...' : 'Dersi Oluştur'}</button>
                                </form>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};

export default InstructorDashboard;
