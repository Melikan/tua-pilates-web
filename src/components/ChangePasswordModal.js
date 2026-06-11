import React, { useState } from 'react';
import styles from './AdminDashboard.module.css';
import { getAuth, EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth';

const ChangePasswordModal = ({ onClose, onShowNotification }) => {
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (newPassword !== confirmPassword) {
            onShowNotification('Yeni şifreler eşleşmiyor.', 'error');
            return;
        }
        if (newPassword.length < 6) {
            onShowNotification('Yeni şifre en az 6 karakter olmalıdır.', 'error');
            return;
        }

        setLoading(true);

        const auth = getAuth();
        const user = auth.currentUser;

        if (!user) {
            onShowNotification('Kullanıcı bulunamadı. Lütfen tekrar giriş yapın.', 'error');
            setLoading(false);
            return;
        }

        // Güvenlik için kullanıcının kimliğini mevcut şifresiyle yeniden doğruluyoruz
        const credential = EmailAuthProvider.credential(user.email, currentPassword);

        try {
            // 1. Adım: Yeniden kimlik doğrulama
            await reauthenticateWithCredential(user, credential);

            // 2. Adım: Kimlik doğrulama başarılıysa şifreyi güncelle
            await updatePassword(user, newPassword);
            
            onShowNotification('Şifre başarıyla güncellendi!', 'success');
            onClose();

        } catch (error) {
            console.error("Şifre güncelleme hatası:", error);
            let errorMessage = 'Bir hata oluştu. Lütfen daha sonra tekrar deneyin.';
            if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
                errorMessage = 'Mevcut şifreniz hatalı.';
            } else if (error.code === 'auth/weak-password') {
                errorMessage = 'Yeni şifre en az 6 karakter olmalıdır.';
            }
            onShowNotification(errorMessage, 'error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={styles.modalOverlay} onClick={onClose}>
            <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
                <h2 className={styles.moduleTitle}>Şifre Değiştir</h2>
                <form onSubmit={handleSubmit} className={styles.classForm}>
                    <div className={styles.formGroup}>
                        <label>Mevcut Şifre</label>
                        <input 
                            type="password" 
                            value={currentPassword} 
                            onChange={e => setCurrentPassword(e.target.value)} 
                            required 
                            className={styles.input}
                        />
                    </div>
                    <div className={styles.formGroup}>
                        <label>Yeni Şifre</label>
                        <input 
                            type="password" 
                            value={newPassword} 
                            onChange={e => setNewPassword(e.target.value)} 
                            required 
                            className={styles.input}
                        />
                    </div>
                    <div className={styles.formGroup}>
                        <label>Yeni Şifre (Tekrar)</label>
                        <input 
                            type="password" 
                            value={confirmPassword} 
                            onChange={e => setConfirmPassword(e.target.value)} 
                            required 
                            className={styles.input}
                        />
                    </div>
                    <div className={styles.modalActions}>
                        <button type="button" onClick={onClose} className={styles.cancelButton}>İptal</button>
                        <button type="submit" className={styles.submitButton} disabled={loading}>
                            {loading ? 'Güncelleniyor...' : 'Şifreyi Değiştir'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ChangePasswordModal;