// src/components/AttendeesModal.js

import React, { useState, useEffect, useMemo } from 'react';
import Select from 'react-select';
import { db } from '../firebase';
import { doc, getDoc, runTransaction, collection, arrayUnion, Timestamp } from 'firebase/firestore';
import styles from './AttendeesModal.module.css';
import ConfirmationModal from './ConfirmationModal';

// YENİ: Üye Ekleme Arayüzü için ayrı bir component
const AddMemberView = ({ classData, allUsers, onAddMember, onCancel, onShowNotification }) => {
    const [selectedUser, setSelectedUser] = useState(null); // { value, label }
    const [selectedUserData, setSelectedUserData] = useState(null);
    const [selectedPackageId, setSelectedPackageId] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    // react-select için kullanıcıları formatla
    const userOptions = useMemo(() => 
        allUsers
            .filter(user => !classData.attendees.includes(user.id)) // Derse zaten kayıtlı olanları listeden çıkar
            .map(user => ({
                value: user.id,
                label: `${user.fullName} (${user.email})`
            })), 
    [allUsers, classData.attendees]);

    // Bir kullanıcı seçildiğinde verilerini (paketlerini) getir
    useEffect(() => {
        if (!selectedUser) {
            setSelectedUserData(null);
            setSelectedPackageId('');
            return;
        }
        const user = allUsers.find(u => u.id === selectedUser.value);
        setSelectedUserData(user);
    }, [selectedUser, allUsers]);

    // Seçilen kullanıcının geçerli ve aktif paketlerini filtrele
    const activePackages = useMemo(() => {
        return selectedUserData?.packages?.filter(p => 
            p && p.classesRemaining > 0 && p.expiryDate && p.expiryDate.toDate() > new Date()
        ) || [];
    }, [selectedUserData]);
    
    const handleAddClick = async () => {
        if (!selectedUser || !selectedPackageId) {
            alert('Lütfen üye ve paket seçimi yapın.');
            return;
        }
        
        setIsLoading(true);
        // Ana component'teki asıl ekleme fonksiyonunu çağır
        await onAddMember(classData, selectedUser.value, selectedPackageId);
        setIsLoading(false);
    };

    return (
        <div className={styles.addMemberContainer}>
            <h4>Derse Yeni Üye Ekle</h4>
            
            <div className={styles.formGroup}>
                <label>1. Üyeyi Seç</label>
                <Select
                    options={userOptions}
                    value={selectedUser}
                    onChange={setSelectedUser}
                    placeholder="Üye adı veya e-posta ile ara..."
                    isClearable
                    isSearchable
                    noOptionsMessage={() => "Uygun üye bulunamadı"}
                />
            </div>

            {selectedUserData && (
                 <div className={styles.formGroup}>
                    <label>2. Kullanılacak Paketi Seç</label>
                    <select value={selectedPackageId} onChange={(e) => setSelectedPackageId(e.target.value)} disabled={activePackages.length === 0}>
                        <option value="">{activePackages.length > 0 ? '-- Paket Seçin --' : 'Seçili üyenin aktif paketi yok'}</option>
                        {activePackages.map(pkg => (
                            <option key={pkg.id} value={pkg.id}>
                                {pkg.name || `Paket (${pkg.classesAssigned} Ders)`} - Kalan Hak: {pkg.classesRemaining}
                            </option>
                        ))}
                    </select>
                </div>
            )}
            
            <div className={styles.addMemberActions}>
                <button onClick={onCancel} className={styles.cancelButton}>Vazgeç</button>
                <button 
                    onClick={handleAddClick} 
                    className={styles.actionButton} 
                    disabled={isLoading || !selectedUser || !selectedPackageId}
                >
                    {isLoading ? 'Ekleniyor...' : 'Üyeyi Derse Ekle'}
                </button>
            </div>
        </div>
    );
};


const AttendeesModal = ({ isOpen, onClose, classData, attendees, loading, onCancelBooking, onAddMember, allUsers, onShowNotification }) => {
    const [confirmModal, setConfirmModal] = useState({ isOpen: false, data: null });
    const [isAddingMember, setIsAddingMember] = useState(false); // YENİ: Üye ekleme modunu kontrol eden state

    if (!isOpen) return null;

    const handleCancelRequest = (attendee) => {
        setConfirmModal({ 
            isOpen: true, 
            data: attendee,
            message: `${attendee.fullName} adlı üyenin "${classData.title}" dersi için rezervasyonunu iptal etmek istediğinize emin misiniz? Ders hakkı üyenin paketine iade edilecektir.`
        });
    };

    const handleConfirm = () => {
        if (onCancelBooking) {
            onCancelBooking(confirmModal.data);
        }
        setConfirmModal({ isOpen: false, data: null });
    };

    // Üye eklendikten sonra modal'ı kapatıp yeniden açarak listeyi tazelemek yerine
    // direkt olarak üye ekleme modunu kapatıyoruz. Ana component veriyi tazeleyip modal'ı kapatacak.
    const handleMemberAdded = async (classData, userId, packageId) => {
        await onAddMember(classData, userId, packageId);
        setIsAddingMember(false); // Ekleme işlemi bitince arayüzü kapat
    };


    return (
        <>
            {confirmModal.isOpen && (
                <ConfirmationModal 
                    message={confirmModal.message}
                    onConfirm={handleConfirm}
                    onCancel={() => setConfirmModal({ isOpen: false, data: null })}
                    confirmText="Evet, İptal Et"
                />
            )}
            <div className={styles.modalBackdrop} onClick={onClose}>
                <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
                    <div className={styles.modalHeader}>
                        <h3>"{classData.title}" Dersi Katılımcıları</h3>
                        <button onClick={onClose} className={styles.closeButton}>&times;</button>
                    </div>
                    <div className={styles.modalBody}>
                        { isAddingMember ? (
                            // YENİ: Üye Ekleme Arayüzü
                            <AddMemberView
                                classData={classData}
                                allUsers={allUsers}
                                onAddMember={handleMemberAdded}
                                onCancel={() => setIsAddingMember(false)}
                                onShowNotification={onShowNotification}
                            />
                        ) : (
                            // MEVCUT: Katılımcı Listesi
                            <>
                                {loading ? (
                                    <p>Yükleniyor...</p>
                                ) : attendees.length > 0 ? (
                                    <ul className={styles.attendeesList}>
                                        {attendees.map(attendee => (
                                            <li key={attendee.userId} className={styles.attendeeItem}>
                                                <div className={styles.attendeeInfo}>
                                                    <span className={styles.attendeeName}>{attendee.fullName}</span>
                                                    <span className={styles.attendeePhone}>{attendee.phoneNumber}</span>
                                                </div>
                                                <button 
                                                    onClick={() => handleCancelRequest(attendee)}
                                                    className={styles.cancelButton}
                                                >
                                                    İptal Et
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p>Bu derse kayıtlı katılımcı bulunmamaktadır.</p>
                                )}
                                <div className={styles.modalFooter}>
                                    <button 
                                        onClick={() => setIsAddingMember(true)}
                                        className={styles.addButton}
                                    >
                                        Derse Üye Ekle
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
};

export default AttendeesModal;