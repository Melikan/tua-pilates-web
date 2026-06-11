import React, { useState } from 'react';
import styles from './AdminDashboard.module.css';

// YENİ PROPLAR: onSetAdminRequest eklendi, onSetInstructorRequest kaldırıldı
const ManagePackagesModal = ({ user, onClose, onUpdate, onDeleteRequest, onSetAdminRequest }) => {
  const [editing, setEditing] = useState({});

  const handleDateChange = (packageId, date) => {
    setEditing(prev => ({ ...prev, [packageId]: date }));
  };
  
  const handleSave = (packageId) => {
    onUpdate(user.id, packageId, editing[packageId]);
    setEditing(prev => ({...prev, [packageId]: undefined}));
  };

  if (!user) return null;

  const isAdmin = user.isAdmin;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h3 className={styles.moduleTitle}>{user.fullName} - Yönet</h3>
          <button onClick={onClose} className={styles.closeButton}>&times;</button>
        </div>
        <div className={styles.body}>
          <h4>Tanımlı Paketler</h4>
          {user.packages && user.packages.length > 0 ? (
            <ul className={styles.packageList}>
              {user.packages.map(pkg => (
                <li key={pkg.id} className={styles.packageItem}>
                  <div className={styles.packageInfo}>
                    <span><strong>{pkg.classesAssigned} Derslik Paket</strong> ({pkg.durationWeeks} Hafta)</span>
                    <span>Kalan: {pkg.classesRemaining}</span>
                    <span>Bitiş: {new Date(pkg.expiryDate.seconds * 1000).toLocaleDateString('tr-TR')}</span>
                    <span>Ücret: {pkg.price} TL</span>
                  </div>
                  <div className={styles.packageActions}>
                    <input 
                      type="date"
                      className={styles.dateInput}
                      onChange={(e) => handleDateChange(pkg.id, e.target.value)}
                    />
                    <button 
                      onClick={() => handleSave(pkg.id)}
                      disabled={!editing[pkg.id]}
                      className={styles.saveButton}
                    >
                      Kaydet
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p>Bu kullanıcıya ait aktif paket bulunmamaktadır.</p>
          )}
        </div>
        {/* DANGER ZONE GÜNCELLENDİ */}
        <div className={styles.dangerZone}>
          <button 
            onClick={() => {
                onSetAdminRequest(user);
                onClose();
            }} 
            className={`${styles.actionButton} ${isAdmin ? styles.removeAdminButton : styles.makeAdminButton}`}>
            {isAdmin ? 'Adminliği Al' : 'Admin Yap'}
          </button>
          <button 
            onClick={() => {
                onDeleteRequest(user);
                onClose();
            }} 
            className={styles.deleteButton}>
            Üyeyi Kalıcı Olarak Sil
          </button>
        </div>
      </div>
    </div>
  );
};

export default ManagePackagesModal;
