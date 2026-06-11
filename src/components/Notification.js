import React, { useEffect } from 'react';
import styles from './Notification.module.css';

const Notification = ({ message, type, onClose }) => {
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => {
        onClose();
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [message, onClose]);

  if (!message) {
    return null;
  }

  const notificationStyle = type === 'success' ? styles.success : styles.error;

  return (
    <div className={`${styles.notification} ${notificationStyle}`}>
      {message}
    </div>
  );
};

export default Notification;