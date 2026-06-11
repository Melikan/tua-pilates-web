import React from 'react';
import styles from './ConfirmationModal.module.css';

const ConfirmationModal = ({ message, onConfirm, onCancel, confirmText, cancelText }) => {
  return (
    <div className={styles.overlay} onClick={onCancel}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.body}>
          <p>{message}</p>
        </div>
        <div className={styles.footer}>
          <button onClick={onCancel} className={`${styles.button} ${styles.cancelButton}`}>
            {cancelText || 'İptal'}
          </button>
          <button onClick={onConfirm} className={`${styles.button} ${styles.confirmButton}`}>
            {confirmText || 'Onayla'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationModal;