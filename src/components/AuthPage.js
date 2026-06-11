import React, { useState } from 'react';
import styles from './AuthPage.module.css';
import { auth, db } from '../firebase';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  sendPasswordResetEmail
} from "firebase/auth";
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';

const AuthPage = ({ onNavigate, onShowNotification }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const createUserProfile = async (user, name, phone) => {
    const userDocRef = doc(db, 'users', user.uid);
    await setDoc(userDocRef, { fullName: name, email: user.email, phoneNumber: phone, createdAt: serverTimestamp(), isAdmin: false, packages: [] });
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
        onShowNotification('Başarıyla giriş yapıldı!', 'success');
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await createUserProfile(userCredential.user, fullName, phoneNumber);
        onShowNotification('Başarıyla kayıt olundu! Lütfen giriş yapın.', 'success');
        setIsLogin(true);
        setFullName('');
        setPhoneNumber('');
      }
    } catch (err) {
      let friendlyMessage = "Bir hata oluştu.";
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') { friendlyMessage = "E-posta veya şifre hatalı."; }
      else if (err.code === 'auth/email-already-in-use') { friendlyMessage = "Bu e-posta adresi zaten kayıtlı."; }
      else if (err.code === 'auth/weak-password') { friendlyMessage = "Şifre en az 6 karakter olmalıdır."; }
      onShowNotification(friendlyMessage, 'error');
    }
    setLoading(false);
  };

  const handlePasswordReset = async () => {
    if (!email) {
      onShowNotification('Lütfen şifresini sıfırlamak istediğiniz hesabın e-posta adresini girin.', 'error');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email);
      onShowNotification('Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.Lütfen spam klasörünüzü kontrol ediniz.', 'success');
    } catch (error) {
      onShowNotification('Bir hata oluştu. E-posta adresinizi kontrol edin.', 'error');
    }
  };

  return (
    <div className={styles.authContainer}>
      <div className={styles.authBox}>
        <h2 className={styles.authTitle}>{isLogin ? 'Giriş Yap' : 'Kayıt Ol'}</h2>
        <form onSubmit={handleAuth}>
          {!isLogin && (
            <>
              <input type="text" placeholder="Ad Soyad" className={styles.input} value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              {/* BU SATIR GÜNCELLENDİ */}
              <input
                type="tel"
                placeholder="Telefon Numarası (örn: 5xxxxxxxxx)"
                className={styles.input}
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                maxLength="11"
                required
              />
            </>
          )}
          <input type="email" placeholder="E-posta Adresi" className={styles.input} value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input type="password" placeholder="Şifre" className={styles.input} value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button type="submit" className={styles.submitButton} disabled={loading}>{loading ? 'İşleniyor...' : (isLogin ? 'Giriş Yap' : 'Kayıt Ol')}</button>
        </form>
        <div className={styles.linksContainer}>
          <button onClick={handlePasswordReset} className={styles.forgotPasswordButton}>
            Şifremi Unuttum
          </button>
          <button onClick={() => { setIsLogin(!isLogin); setFullName(''); setPhoneNumber(''); }} className={styles.toggleButton}>
            {isLogin ? 'Hesabın yok mu? Kayıt Ol' : 'Zaten hesabın var mı?'}
          </button>
        </div>
        <button onClick={() => onNavigate('landing')} className={styles.backButton}>&larr; Ana Sayfaya Dön</button>
      </div>
    </div>
  );
};

export default AuthPage;
