import React, { useState, useEffect } from 'react';
import styles from './AdminDashboard.module.css';

const EditClassModal = ({ classData, onUpdate, onClose }) => {
    // Form state'lerini düzenlenecek dersin verileriyle başlatıyoruz
    const [title, setTitle] = useState('');
    const [instructorName, setInstructorName] = useState('');
    const [classDateTime, setClassDateTime] = useState('');
    const [duration, setDuration] = useState(50);
    const [capacity, setCapacity] = useState(8);
    const [branch, setBranch] = useState('Konyaaltı');
    const [isUpdating, setIsUpdating] = useState(false);

    // Component yüklendiğinde veya düzenlenecek ders değiştiğinde state'leri doldur
    useEffect(() => {
        if (classData) {
            setTitle(classData.title || '');
            setInstructorName(classData.instructorName || '');
            setDuration(classData.duration || 50);
            setCapacity(classData.capacity || 8);
            setBranch(classData.branch || 'Konyaaltı');
            // Firestore Timestamp'ini <input type="datetime-local"> formatına çeviriyoruz
            if (classData.classDateTime && typeof classData.classDateTime.toDate === 'function') {
                const date = classData.classDateTime.toDate();
                // Tarih ve saati YYYY-MM-DDTHH:mm formatına getir
                const localISOString = new Date(date.getTime() - (date.getTimezoneOffset() * 60000)).toISOString().slice(0, 16);
                setClassDateTime(localISOString);
            }
        }
    }, [classData]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsUpdating(true);
        
        const updatedData = {
            title,
            instructorName,
            duration: Number(duration),
            capacity: Number(capacity),
            branch,
            classDateTime: new Date(classDateTime) // Güncellerken Date objesine çeviriyoruz
        };
        
        try {
            // onUpdate prop'u aracılığıyla AdminDashboard'daki ana fonksiyonu çağır
            await onUpdate(classData.id, updatedData);
            alert("Ders başarıyla güncellendi!");
            onClose(); // İşlem bitince modalı kapat
        } catch (error) {
            alert("Ders güncellenirken bir hata oluştu.");
            console.error("Ders güncelleme hatası:", error);
        } finally {
            setIsUpdating(false);
        }
    };
    
    // Eğer düzenlenecek ders verisi yoksa modalı render etme
    if (!classData) return null;

    return (
        <div className={styles.modalOverlay} onClick={onClose}>
            <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
                <h2 className={styles.moduleTitle}>Dersi Düzenle</h2>
                <form onSubmit={handleSubmit} className={styles.classForm}>
                    <div className={styles.formRow}>
                        <div className={styles.formGroup}>
                            <label>Şube</label>
                            <select value={branch} onChange={(e) => setBranch(e.target.value)} required>
                                <option value="Konyaaltı">Konyaaltı</option>
                                <option value="Kültür">Kültür</option>
                            </select>
                        </div>
                    </div>
                    <div className={styles.formRow}>
                        <div className={styles.formGroup}><label>Ders Adı</label><input required type="text" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
                        <div className={styles.formGroup}><label>Eğitmen Adı</label><input required type="text" value={instructorName} onChange={(e) => setInstructorName(e.target.value)} /></div>
                    </div>
                    <div className={styles.formRow}>
                        <div className={styles.formGroup}><label>Tarih ve Saat</label><input required type="datetime-local" value={classDateTime} onChange={(e) => setClassDateTime(e.target.value)} /></div>
                        <div className={styles.formGroup}><label>Süre (dakika)</label><input required type="number" value={duration} onChange={(e) => setDuration(e.target.value)} /></div>
                        <div className={styles.formGroup}><label>Kontenjan</label><input required type="number" value={capacity} onChange={(e) => setCapacity(e.target.value)} /></div>
                    </div>
                    <div className={styles.modalActions}>
                        <button type="button" onClick={onClose} className={styles.cancelButton}>İptal</button>
                        <button type="submit" className={styles.submitButton} disabled={isUpdating}>
                            {isUpdating ? 'Güncelleniyor...' : 'Değişiklikleri Kaydet'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EditClassModal;