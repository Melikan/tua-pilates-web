import React from 'react';
import styles from './LandingPage.module.css';

const LandingPage = ({ onNavigate }) => {
  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <img 
          src="/logo.png" 
          alt="Tua Pilates Logo" 
          className={styles.landingLogo} 
        />
        <h1 className={styles.title}>
          Tua Pilates Studio
        </h1>
        <p className={styles.subtitle}>
          Vücudunuzun potansiyelini keşfedin. Beden, zihin ve ruh uyumu için doğru yerdesiniz.
        </p>
        <div className={styles.buttonGroup}>
          <button 
            onClick={() => onNavigate('auth')} 
            className={`${styles.button} ${styles.primaryButton}`}
          >
            Giriş Yap / Kayıt Ol
          </button>
          <button 
            onClick={() => onNavigate('schedule')} 
            className={`${styles.button} ${styles.secondaryButton}`}
          >
            Ders Programını Görüntüle
          </button>
        </div>
      </div>
      <footer className={styles.footer}>
        <span>© {new Date().getFullYear()} Tua Pilates Studio. Tüm hakları saklıdır.</span>
        <span className={styles.separator}>|</span>
        <a href="#!" onClick={(e) => { e.preventDefault(); onNavigate('privacy'); }} className={styles.footerLink}>
          Gizlilik Politikası
        </a>
      </footer>
    </div>
  );
};

export default LandingPage;
