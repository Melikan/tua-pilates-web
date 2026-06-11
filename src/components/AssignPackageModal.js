import React, { useState } from 'react';
import styles from './AdminDashboard.module.css'; // Stil dosyasını yeniden kullanıyoruz

const AssignPackageModal = ({ user, onClose, onAssign }) => {
  const [classes, setClasses] = useState(8); // Varsayılan ders sayısı
  const [weeks, setWeeks] = useState(4);     // YENİ: Varsayılan süre 4 hafta
  const [price, setPrice] = useState('');    // YENİ: Paket ücreti
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    // YENİ: Artık 3 parametre gönderiyoruz
    await onAssign(user.id, parseInt(classes), parseInt(weeks), Number(price));
    setLoading(false);
    onClose();
  };

  if (!user) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h3 className={styles.moduleTitle}>Paket Tanımla</h3>
          <button onClick={onClose} className={styles.closeButton}>&times;</button>
        </div>
        <div className={styles.body}>
          <p>
            <strong>{user.fullName}</strong> adlı üyeye paket tanımlıyorsunuz.
          </p>
          <form onSubmit={handleSubmit} className={styles.classForm}>
            <div className={styles.formRow}>
                <div className={styles.formGroup}>
                    <label htmlFor="classes">Atanacak Ders Sayısı:</label>
                    <input
                        type="number"
                        id="classes"
                        className={styles.input}
                        value={classes}
                        onChange={(e) => setClasses(e.target.value)}
                        min="1"
                        required
                    />
                </div>
                <div className={styles.formGroup}>
                    <label htmlFor="price">Paket Ücreti (TL):</label>
                    <input
                        type="number"
                        id="price"
                        placeholder="Örn: 2500"
                        className={styles.input}
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        min="0"
                        required
                    />
                </div>
            </div>
            <div className={styles.formRow}>
                <div className={styles.formGroup}>
                    <label htmlFor="weeks">Paket Süresi (Hafta):</label>
                    <select 
                        id="weeks" 
                        value={weeks} 
                        onChange={(e) => setWeeks(e.target.value)} 
                        className={styles.input}
                        required
                    >
                        {/* 1'den 12'ye kadar hafta seçenekleri oluştur */}
                        {Array.from({ length: 12 }, (_, i) => i + 1).map(weekNum => (
                            <option key={weekNum} value={weekNum}>{weekNum} Hafta</option>
                        ))}
                    </select>
                </div>
            </div>
            
            <button type="submit" className={styles.submitButton} disabled={loading}>
              {loading ? 'İşleniyor...' : 'Paketi Kaydet'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AssignPackageModal;
