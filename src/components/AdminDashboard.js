// src/components/AdminDashboard.js

import React, { useState, useEffect, useCallback } from 'react';
import { db } from '../firebase';
import { collection, getDocs, doc, updateDoc, Timestamp, arrayUnion, arrayRemove, deleteDoc, addDoc, query, where, orderBy, getDoc, writeBatch, runTransaction } from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';
import styles from './AdminDashboard.module.css';

// Modal ve Diğer Component'ler
import AssignPackageModal from './AssignPackageModal';
import ManagePackagesModal from './ManagePackagesModal';
import ConfirmationModal from './ConfirmationModal';
import AttendeesModal from './AttendeesModal';
import EditClassModal from './EditClassModal';
import ReportsTab from './ReportsTab';
import AdminBulkBooking from './AdminBulkBooking';

import { toZonedTime } from 'date-fns-tz';

const AdminDashboard = ({ currentUser, onShowNotification }) => {
    const [view, setView] = useState('users');
    const [users, setUsers] = useState([]);
    const [classes, setClasses] = useState([]);
    const [branches, setBranches] = useState([]);
    const [classTypes, setClassTypes] = useState([]);
    const [instructors, setInstructors] = useState([]);
    const [newBranchName, setNewBranchName] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [assignModal, setAssignModal] = useState({ isOpen: false, user: null });
    const [manageModal, setManageModal] = useState({ isOpen: false, user: null });
    const [confirmModal, setConfirmModal] = useState({ isOpen: false, data: null, type: '', message: '' });
    const [attendeesModal, setAttendeesModal] = useState({ isOpen: false, classTitle: '', attendees: [], loading: false });
    const [editModal, setEditModal] = useState({ isOpen: false, classData: null });
    const [filterDate, setFilterDate] = useState('');
    const [showPastClasses, setShowPastClasses] = useState(false);
    const [filterBranch, setFilterBranch] = useState('Tümü');
    const [showOnlyMyClasses, setShowOnlyMyClasses] = useState(false);
    const timeZone = 'Europe/Istanbul';
    const [newClassTypeName, setNewClassTypeName] = useState('');
    const [newClassTypeCapacity, setNewClassTypeCapacity] = useState('');
    const [manualClassTypeId, setManualClassTypeId] = useState('');
    const [manualInstructorId, setManualInstructorId] = useState('');
    const [manualClassDateTime, setManualClassDateTime] = useState('');
    const [manualDuration, setManualDuration] = useState(50);
    const [manualCapacity, setManualCapacity] = useState('');
    const [manualBranch, setManualBranch] = useState('');
    const [isCreatingManualClass, setIsCreatingManualClass] = useState(false);
    const [generatorBranch, setGeneratorBranch] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [selectedDays, setSelectedDays] = useState({ 1: false, 2: false, 3: false, 4: false, 5: false, 6: false, 0: false });
    const [selectedClassTypes, setSelectedClassTypes] = useState({});
    const [selectedInstructorId, setSelectedInstructorId] = useState('');
    const [classTimes, setClassTimes] = useState('10:00, 11:00, 12:30, 14:00, 15:00, 16:00, 17:00, 18:00, 19:00, 20:00');
    const [isGenerating, setIsGenerating] = useState(false);

    const fetchAllData = useCallback(async () => {
        try {
            const usersPromise = getDocs(collection(db, 'users'));
            const classesPromise = getDocs(query(collection(db, 'classes'), orderBy("classDateTime", "asc")));
            const branchesPromise = getDocs(query(collection(db, 'branches'), orderBy("name")));
            const classTypesPromise = getDocs(query(collection(db, 'classTypes'), orderBy("name")));

            const [userSnapshot, classSnapshot, branchesSnapshot, classTypesSnapshot] = await Promise.all([usersPromise, classesPromise, branchesPromise, classTypesPromise]);

            const userList = userSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setUsers(userList);

            setClasses(classSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
            
            const branchesList = branchesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setBranches(branchesList);

            const classTypesList = classTypesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setClassTypes(classTypesList);

            const instructorsList = userList.filter(user => user.role === 'instructor' || user.isAdmin);
            setInstructors(instructorsList);
            
        } catch (error) {
            console.error("Veri çekilirken hata oluştu:", error);
            onShowNotification("Veriler yüklenirken bir hata oluştu.", "error");
        }
    }, [onShowNotification]);

    useEffect(() => {
        fetchAllData();
    }, [fetchAllData]);

    useEffect(() => {
        if (branches.length > 0) {
            if (!generatorBranch) setGeneratorBranch(branches[0].name);
            if (!manualBranch) setManualBranch(branches[0].name);
        }
        if (instructors.length > 0) {
            if (!selectedInstructorId) setSelectedInstructorId(instructors[0].id);
            if (!manualInstructorId) setManualInstructorId(instructors[0].id);
        }
        if (classTypes.length > 0 && !manualClassTypeId) {
            setManualClassTypeId(classTypes[0].id);
        }
    }, [branches, instructors, classTypes, generatorBranch, manualBranch, selectedInstructorId, manualInstructorId, manualClassTypeId]);

    const handleAddClassType = async (e) => {
        e.preventDefault();
        if (!newClassTypeName.trim() || !newClassTypeCapacity) {
            onShowNotification('Ders tipi adı ve kapasitesi boş olamaz.', 'error');
            return;
        }
        try {
            await addDoc(collection(db, 'classTypes'), { 
                name: newClassTypeName.trim(),
                defaultCapacity: Number(newClassTypeCapacity)
            });
            onShowNotification(`"${newClassTypeName.trim()}" ders tipi başarıyla eklendi.`, 'success');
            setNewClassTypeName('');
            setNewClassTypeCapacity('');
            await fetchAllData();
        } catch (error) {
            onShowNotification('Ders tipi eklenirken bir hata oluştu.', 'error');
        }
    };

    const handleDeleteClassTypeRequest = (classTypeToDelete) => {
        setConfirmModal({
            isOpen: true,
            data: classTypeToDelete,
            type: 'deleteClassType',
            message: `"${classTypeToDelete.name}" ders tipini silmek istediğinize emin misiniz? Bu işlem geri alınamaz.`
        });
    };
    
    const handleDeleteClassTypeConfirm = async () => {
        const classTypeToDelete = confirmModal.data;
        if (!classTypeToDelete) return;
        try {
            await deleteDoc(doc(db, 'classTypes', classTypeToDelete.id));
            onShowNotification('Ders tipi başarıyla silindi.', 'success');
            await fetchAllData();
        } catch (error) {
            onShowNotification('Ders tipi silinirken bir hata oluştu.', 'error');
        } finally {
            setConfirmModal({ isOpen: false, data: null, type: '' });
        }
    };

    const handleAddBranch = async (e) => {
        e.preventDefault();
        if (!newBranchName.trim()) {
            onShowNotification('Şube adı boş olamaz.', 'error');
            return;
        }
        try {
            await addDoc(collection(db, 'branches'), { name: newBranchName.trim() });
            onShowNotification(`"${newBranchName.trim()}" şubesi başarıyla eklendi.`, 'success');
            setNewBranchName('');
            await fetchAllData();
        } catch (error) {
            onShowNotification('Şube eklenirken bir hata oluştu.', 'error');
        }
    };

    const handleDeleteBranchRequest = (branchToDelete) => {
        setConfirmModal({
            isOpen: true,
            data: branchToDelete,
            type: 'deleteBranch',
            message: `"${branchToDelete.name}" şubesini silmek istediğinize emin misiniz? Bu işlem geri alınamaz.`
        });
    };

    const handleDeleteBranchConfirm = async () => {
        const branchToDelete = confirmModal.data;
        if (!branchToDelete) return;
        try {
            await deleteDoc(doc(db, 'branches', branchToDelete.id));
            onShowNotification('Şube başarıyla silindi.', 'success');
            await fetchAllData();
        } catch (error) {
            onShowNotification('Şube silinirken bir hata oluştu.', 'error');
        } finally {
            setConfirmModal({ isOpen: false, data: null, type: '' });
        }
    };
    
    const handleAssignPackage = async (userId, classesCount, durationWeeks, price) => {
        const userDocRef = doc(db, 'users', userId);
        const nowInTurkey = toZonedTime(new Date(), timeZone);
        const expiryDate = new Date(nowInTurkey.getTime() + durationWeeks * 7 * 24 * 60 * 60 * 1000);

        const newPackage = { 
            id: uuidv4(), 
            classesAssigned: classesCount, 
            classesRemaining: classesCount, 
            assignedAt: Timestamp.fromDate(nowInTurkey), 
            expiryDate: Timestamp.fromDate(expiryDate),
            price: price,
            durationWeeks: durationWeeks,
        };

        try {
            await updateDoc(userDocRef, { packages: arrayUnion(newPackage) });
            await fetchAllData();
            onShowNotification('Paket başarıyla eklendi!', 'success');
        } catch (error) {
            console.error("Paket eklenirken hata: ", error);
            onShowNotification("Paket eklenirken bir hata oluştu.", "error");
        }
    };

    const handleUpdatePackage = async (userId, packageId, newExpiryDateStr) => {
        const userDocRef = doc(db, 'users', userId);
        const newExpiryDate = Timestamp.fromDate(new Date(newExpiryDateStr));
        try {
            const userDoc = await getDoc(userDocRef);
            if (!userDoc.exists()) throw new Error("Kullanıcı bulunamadı!");
            const userData = userDoc.data();
            const updatedPackages = userData.packages.map(pkg => pkg.id === packageId ? { ...pkg, expiryDate: newExpiryDate } : pkg);
            await updateDoc(userDocRef, { packages: updatedPackages });
            await fetchAllData();
            onShowNotification('Paket süresi güncellendi!', 'success');
            setManageModal({ isOpen: false, user: null });
        } catch (error) {
            console.error("Paket güncellenirken hata: ", error);
            onShowNotification("Paket güncellenirken bir hata oluştu.", "error");
        }
    };

    const handleSetAdminStatusRequest = (userToUpdate) => {
        const isCurrentlyAdmin = userToUpdate.isAdmin;
        setConfirmModal({
            isOpen: true,
            data: userToUpdate,
            type: 'setAdmin',
            message: `"${userToUpdate.fullName}" adlı kullanıcıyı ${isCurrentlyAdmin ? "adminlikten çıkarmak" : "admin yapmak"} istediğinize emin misiniz?`
        });
    };

    const handleSetAdminStatusConfirm = async () => {
        const userToUpdate = confirmModal.data;
        if (!userToUpdate) return;
        const newStatus = !userToUpdate.isAdmin;
        const userDocRef = doc(db, 'users', userToUpdate.id);
        try {
            await updateDoc(userDocRef, { isAdmin: newStatus });
            await fetchAllData();
            onShowNotification(`Kullanıcı başarıyla ${newStatus ? 'admin yapıldı' : 'adminlikten çıkarıldı'}.`, 'success');
        } catch (error) {
            console.error("Admin durumu güncellenirken hata: ", error);
            onShowNotification("İşlem sırasında bir hata oluştu.", "error");
        } finally {
            setConfirmModal({ isOpen: false, data: null, type: '' });
        }
    };

    const handleSetInstructorStatusRequest = (userToUpdate) => {
        const isCurrentlyInstructor = userToUpdate.role === 'instructor';
        setConfirmModal({
            isOpen: true,
            data: userToUpdate,
            type: 'setInstructor',
            message: `"${userToUpdate.fullName}" adlı kullanıcıyı ${isCurrentlyInstructor ? "eğitmenlikten çıkarmak" : "eğitmen yapmak"} istediğinize emin misiniz?`
        });
    };

    const handleSetInstructorStatusConfirm = async () => {
        const userToUpdate = confirmModal.data;
        if (!userToUpdate) return;
        
        const isCurrentlyInstructor = userToUpdate.role === 'instructor';
        const newRole = isCurrentlyInstructor ? 'member' : 'instructor';
        const userDocRef = doc(db, 'users', userToUpdate.id);

        try {
            await updateDoc(userDocRef, { role: newRole });
            await fetchAllData();
            onShowNotification(`Kullanıcı rolü başarıyla "${newRole}" olarak güncellendi.`, 'success');
        } catch (error) {
            console.error("Eğitmen durumu güncellenirken hata: ", error);
            onShowNotification("İşlem sırasında bir hata oluştu.", "error");
        } finally {
            setConfirmModal({ isOpen: false, data: null, type: '' });
        }
    };

    const handleDeleteUserConfirm = async () => {
        const userToDelete = confirmModal.data;
        const userDocRef = doc(db, 'users', userToDelete.id);
        try {
            await deleteDoc(userDocRef);
            await fetchAllData();
            onShowNotification(`${userToDelete.fullName} adlı kullanıcı başarıyla silindi.`, 'success');
        } catch (error) {
            console.error("Kullanıcı silinirken hata: ", error);
            onShowNotification("Kullanıcı silinirken bir hata oluştu.", "error");
        } finally {
            setConfirmModal({ isOpen: false, data: null, type: '' });
            setManageModal({ isOpen: false, user: null });
        }
    };

    const handleManualCreateClass = async (e) => {
        e.preventDefault();
        setIsCreatingManualClass(true);
        
        const selectedClassType = classTypes.find(ct => ct.id === manualClassTypeId);
        const selectedInstructor = instructors.find(i => i.id === manualInstructorId);

        if (!selectedClassType || !selectedInstructor) {
            onShowNotification("Ders tipi veya eğitmen bulunamadı.", "error");
            setIsCreatingManualClass(false);
            return;
        }

        const newClassData = { 
            title: selectedClassType.name, 
            instructorId: selectedInstructor.id,
            instructorName: selectedInstructor.fullName, 
            classDateTime: Timestamp.fromDate(new Date(manualClassDateTime)), 
            duration: Number(manualDuration), 
            capacity: Number(manualCapacity || selectedClassType.defaultCapacity), 
            attendees: [], 
            branch: manualBranch 
        };
        try {
            await addDoc(collection(db, 'classes'), newClassData);
            setManualClassDateTime('');
            await fetchAllData();
            onShowNotification('Ders başarıyla oluşturuldu!', 'success');
        } catch (error) {
            console.error("Ders oluşturulurken hata: ", error);
            onShowNotification("Ders oluşturulurken bir hata oluştu.", "error");
        } finally {
            setIsCreatingManualClass(false);
        }
    };

    const handleViewAttendees = async (targetClass) => {
        setAttendeesModal({ 
        isOpen: true, 
        classData: targetClass, // classTitle ve classId yerine direkt objeyi yolluyoruz
        attendees: [], 
        loading: true, 
        allUsers: users // Üye ekleme dropdown'ı için tüm kullanıcılar
    });
        try {
            const bookingsQuery = query(
                collection(db, 'bookings'), 
                where('classId', '==', targetClass.id),
                where('status', '==', 'active')
            );
            const bookingsSnapshot = await getDocs(bookingsQuery);
            const bookingsData = bookingsSnapshot.docs.map(doc => ({ bookingId: doc.id, ...doc.data() }));

            if (bookingsData.length === 0) {
                setAttendeesModal(prev => ({ ...prev, attendees: [], loading: false }));
                return;
            }

            const userIds = bookingsData.map(b => b.userId);
            const usersQuery = query(collection(db, 'users'), where('__name__', 'in', userIds));
            const usersSnapshot = await getDocs(usersQuery);
            const usersData = {};
            usersSnapshot.forEach(doc => { usersData[doc.id] = doc.data(); });
            
            const attendeesList = bookingsData.map(booking => ({
                ...booking,
                fullName: usersData[booking.userId]?.fullName || 'İsimsiz Üye',
                phoneNumber: usersData[booking.userId]?.phoneNumber || 'N/A'
            }));

            setAttendeesModal(prev => ({ ...prev, attendees: attendeesList, loading: false }));
        } catch (error) {
            console.error("Katılımcılar çekilirken hata:", error);
            onShowNotification("Katılımcılar çekilirken bir hata oluştu.", "error");
            setAttendeesModal({ isOpen: false, classTitle: '', attendees: [], loading: false, classId: null });
        }
    };

    const handleAdminCancelBooking = async (bookingData) => {
        const { bookingId, userId, classId, packageId } = bookingData;
        try {
            await runTransaction(db, async (transaction) => {
                const userDocRef = doc(db, 'users', userId);
                const classDocRef = doc(db, 'classes', classId);
                const bookingDocRef = doc(db, 'bookings', bookingId);
                
                const userDoc = await transaction.get(userDocRef);
                if (!userDoc.exists()) throw new Error("İptal edilecek üye bulunamadı.");

                const userData = userDoc.data();
                let packages = [...userData.packages];
                const packageIndex = packages.findIndex(p => p.id === packageId);

                if (packageIndex !== -1) {
                    packages[packageIndex].classesRemaining += 1;
                } else {
                    const nowInTurkey = toZonedTime(new Date(), timeZone);
                    const activePackages = packages.filter(p => p && p.expiryDate.toDate() > nowInTurkey).sort((a, b) => b.expiryDate.seconds - a.expiryDate.seconds);
                    if (activePackages.length > 0) {
                        const packageToRefundIndex = packages.findIndex(p => p.id === activePackages[0].id);
                        packages[packageToRefundIndex].classesRemaining += 1;
                    } else {
                        throw new Error("Üyenin hak iadesi yapılacak aktif bir paketi bulunamadı.");
                    }
                }
                
                transaction.update(userDocRef, { packages });
                transaction.update(classDocRef, { attendees: arrayRemove(userId) });
                transaction.update(bookingDocRef, { status: 'cancelled_by_admin' });
            });

            onShowNotification("Rezervasyon başarıyla iptal edildi ve ders hakkı iade edildi.", "success");
            setAttendeesModal(prev => ({ ...prev, isOpen: false }));
            await fetchAllData();
        } catch (error) {
            console.error("Admin rezervasyon iptal hatası:", error);
            onShowNotification(`Hata: ${error.message}`, "error");
        }
    };

    const handleAddMemberToClass = async (classData, userId, packageId) => {
    if (!classData || !userId || !packageId) {
        onShowNotification("Eksik bilgi: Ders, üye veya paket seçilmedi.", "error");
        return;
    }

    if (classData.attendees.length >= classData.capacity) {
        onShowNotification('Dersin kontenjanı zaten dolu.', 'error');
        return;
    }

    if (classData.attendees.includes(userId)) {
        onShowNotification('Bu üye zaten derse kayıtlı.', 'error');
        return;
    }

    try {
        await runTransaction(db, async (transaction) => {
            const userDocRef = doc(db, 'users', userId);
            const classDocRef = doc(db, 'classes', classData.id);
            const newBookingRef = doc(collection(db, 'bookings'));

            const userDoc = await transaction.get(userDocRef);
            if (!userDoc.exists()) {
                throw new Error("Üye bulunamadı.");
            }

            const userData = userDoc.data();
            const packages = [...userData.packages];
            const packageIndex = packages.findIndex(p => p.id === packageId);

            if (packageIndex === -1) {
                throw new Error("Seçilen paket üyede bulunamadı.");
            }

            if (packages[packageIndex].classesRemaining <= 0) {
                throw new Error("Seçilen pakette yeterli ders hakkı yok.");
            }

            // 1. Üyenin paketinden 1 hak düş
            packages[packageIndex].classesRemaining -= 1;
            transaction.update(userDocRef, { packages });

            // 2. Üyeyi dersin katılımcı listesine ekle
            transaction.update(classDocRef, { attendees: arrayUnion(userId) });
            
            // 3. Yeni bir booking kaydı oluştur
            transaction.set(newBookingRef, {
                userId: userId,
                classId: classData.id,
                packageId: packageId,
                bookingDate: Timestamp.now(),
                status: 'active'
            });
        });

        onShowNotification("Üye derse başarıyla eklendi!", "success");
        setAttendeesModal({ isOpen: false }); // İşlem sonrası modal'ı kapat
        await fetchAllData(); // Tüm veriyi yenile (en kolayı)

    } catch (error) {
        console.error("Derse üye eklenirken hata:", error);
        onShowNotification(`Hata: ${error.message}`, "error");
    }
};

    const handleDeleteClassRequest = (classToDelete) => {
        setConfirmModal({ isOpen: true, data: classToDelete, type: 'deleteClass', message: `'${classToDelete.title}' (${classToDelete.branch}) dersini kalıcı olarak silmek istediğinize emin misiniz?` });
    };
    
    const handleDeleteClassConfirm = async () => {
        const classToDelete = confirmModal.data;
        if (!classToDelete) return;
        const classDocRef = doc(db, 'classes', classToDelete.id);
        const attendeeIds = classToDelete.attendees || [];
        const nowInTurkey = toZonedTime(new Date(), timeZone);
        const isPastClass = classToDelete.classDateTime && classToDelete.classDateTime.toDate() < nowInTurkey;
        try {
            if (isPastClass || attendeeIds.length === 0) {
                await deleteDoc(classDocRef);
                onShowNotification(`Ders başarıyla silindi. ${isPastClass ? 'Geçmiş ders olduğu için hak iadesi yapılmadı.' : ''}`, 'success');
            } else {
                await runTransaction(db, async (transaction) => {
                    for (const userId of attendeeIds) {
                        const userDocRef = doc(db, 'users', userId);
                        const userDoc = await transaction.get(userDocRef);
                        if (userDoc.exists()) {
                            const userData = userDoc.data();
                            const packages = userData.packages || [];
                            const activePackages = packages.filter(p => p && p.expiryDate.toDate() > nowInTurkey).sort((a, b) => b.expiryDate.seconds - a.expiryDate.seconds);
                            if (activePackages.length > 0) {
                                const packageToRefund = activePackages[0];
                                const packageIndex = packages.findIndex(p => p.id === packageToRefund.id);
                                if (packageIndex !== -1) {
                                    packages[packageIndex].classesRemaining += 1;
                                    transaction.update(userDocRef, { packages: packages });
                                }
                            }
                        }
                    }
                    transaction.delete(classDocRef);
                });
                onShowNotification('Ders silindi ve katılımcıların hakları iade edildi.', 'success');
            }
            await fetchAllData();
        } catch (error) {
            console.error("Ders silinirken hata:", error);
            onShowNotification("İşlem sırasında bir hata oluştu.", "error");
        } finally {
            setConfirmModal({ isOpen: false, data: null, type: '' });
        }
    };
    
    const handleEditClassRequest = (classToEdit) => {
        setEditModal({ isOpen: true, classData: classToEdit });
    };

    const handleUpdateClass = async (classId, updatedData) => {
        const classDocRef = doc(db, 'classes', classId);
        const dataToUpdate = { ...updatedData, classDateTime: Timestamp.fromDate(updatedData.classDateTime) };
        try {
            await updateDoc(classDocRef, dataToUpdate);
            setEditModal({ isOpen: false, classData: null });
            await fetchAllData();
        } catch (error) {
            console.error("Ders güncellenirken hata:", error);
            throw error;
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
        if (!selectedInstructorId) { onShowNotification('Lütfen bir eğitmen seçin.', 'error'); return; }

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
                        const instructor = instructors.find(i => i.id === selectedInstructorId);
                        if (classType && instructor) {
                            const classDateTime = new Date(currentDate);
                            classDateTime.setHours(Number(hour), Number(minute), 0, 0);
                            generated.push({
                                title: classType.name,
                                instructorId: instructor.id,
                                instructorName: instructor.fullName,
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
            await fetchAllData();
            onShowNotification(`${classesToCreate.length} ders başarıyla oluşturuldu!`, 'success');
        } catch (error) {
            console.error("Toplu ders oluşturulurken hata:", error);
            onShowNotification("Dersler oluşturulurken bir hata oluştu.", "error");
        } finally {
            setIsGenerating(false);
            setConfirmModal({ isOpen: false, data: null, type: '' });
        }
    };
    
    const handleMarkInstructorNoShowRequest = (cls) => {
        const isMarked = cls.classStatus === 'instructor_no_show';
        setConfirmModal({
            isOpen: true,
            data: cls,
            type: 'markNoShow',
            message: `Bu dersi "${isMarked ? 'Normal' : 'Eğitmen Gelmedi'}" olarak işaretlemek istediğinize emin misiniz?`
        });
    };

    const handleMarkInstructorNoShowConfirm = async () => {
        const classToUpdate = confirmModal.data;
        if (!classToUpdate) return;
        
        const isMarked = classToUpdate.classStatus === 'instructor_no_show';
        const newStatus = isMarked ? 'completed' : 'instructor_no_show';
        
        try {
            const classDocRef = doc(db, 'classes', classToUpdate.id);
            await updateDoc(classDocRef, { classStatus: newStatus });
            await fetchAllData();
            onShowNotification('Ders durumu başarıyla güncellendi.', 'success');
        } catch (error) {
            onShowNotification('Durum güncellenirken bir hata oluştu.', 'error');
        } finally {
            setConfirmModal({ isOpen: false, data: null, type: '' });
        }
    };
    
    const filteredUsers = users.filter(user => user.fullName && user.fullName.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const filteredClasses = classes
        .filter(cls => {
            if (filterBranch === 'Tümü') return true;
            return cls.branch === filterBranch;
        })
        .filter(cls => {
            if (!filterDate) return true;
            const classDate = cls.classDateTime.toDate();
            const selected = new Date(filterDate + 'T00:00:00');
            return classDate.getFullYear() === selected.getFullYear() &&
                classDate.getMonth() === selected.getMonth() &&
                classDate.getDate() === selected.getDate();
        })
        .filter(cls => {
            if (showPastClasses) return true;
            if (!cls.classDateTime || !cls.duration) return false;
            const nowInTurkey = toZonedTime(new Date(), timeZone);
            const classEndTime = new Date(cls.classDateTime.seconds * 1000 + cls.duration * 60000);
            return classEndTime >= nowInTurkey;
        })
        .filter(cls => {
            if (!showOnlyMyClasses) return true;
            return cls.instructorId === currentUser.id;
        });

    const getConfirmAction = () => {
        switch (confirmModal.type) {
            case 'deleteUser': return handleDeleteUserConfirm;
            case 'setAdmin': return handleSetAdminStatusConfirm;
            case 'deleteClass': return handleDeleteClassConfirm;
            case 'deleteBranch': return handleDeleteBranchConfirm;
            case 'deleteClassType': return handleDeleteClassTypeConfirm;
            case 'setInstructor': return handleSetInstructorStatusConfirm;
            case 'createClassesPreview': return handleCreateClassesFromPreview;
            case 'markNoShow': return handleMarkInstructorNoShowConfirm;
            default: return () => console.log("Bilinmeyen onay türü");
        }
    };

    return (
        <>
            {assignModal.isOpen && <AssignPackageModal user={assignModal.user} onClose={() => setAssignModal({ isOpen: false, user: null })} onAssign={handleAssignPackage} />}
            {manageModal.isOpen && <ManagePackagesModal user={manageModal.user} onClose={() => setManageModal({ isOpen: false, user: null })} onUpdate={handleUpdatePackage} onDeleteRequest={(user) => setConfirmModal({isOpen: true, data: user, type: 'deleteUser', message: `${user.fullName} adlı üyeyi kalıcı olarak silmek istediğinize emin misiniz?`})} onSetInstructorRequest={handleSetInstructorStatusRequest} onSetAdminRequest={handleSetAdminStatusRequest} />}
            {confirmModal.isOpen && <ConfirmationModal message={confirmModal.message} onConfirm={getConfirmAction()} onCancel={() => setConfirmModal({ isOpen: false, data: null, type: '' })} confirmText="Evet, Onayla" />}
            {attendeesModal.isOpen && <AttendeesModal 
    {...attendeesModal} 
    onClose={() => setAttendeesModal({ isOpen: false })} 
    onCancelBooking={handleAdminCancelBooking}
    // YENİ EKLENEN PROPLAR
    onAddMember={handleAddMemberToClass}
    onShowNotification={onShowNotification} 
/>}
            {editModal.isOpen && <EditClassModal classData={editModal.classData} onUpdate={handleUpdateClass} onClose={() => setEditModal({ isOpen: false, classData: null })} branches={branches} />}
            <div className={styles.container}>
                <div className={styles.adminNav}>
                    <button onClick={() => setView('users')} className={view === 'users' ? styles.active : ''}>Üye Yönetimi</button>
                    <button onClick={() => setView('classes')} className={view === 'classes' ? styles.active : ''}>Ders Yönetimi</button>
                    <button onClick={() => setView('bulkBooking')} className={view === 'bulkBooking' ? styles.active : ''}>Toplu Rezervasyon</button>
                    <button onClick={() => setView('create')} className={view === 'create' ? styles.active : ''}>Yeni Ders Oluştur</button>
                    <button onClick={() => setView('branches')} className={view === 'branches' ? styles.active : ''}>Şube ve Ders Tipi Yönetimi</button>
                    <button onClick={() => setView('reports')} className={view === 'reports' ? styles.active : ''}>Raporlar</button>
                </div>

                <div className={styles.content}>
                    {view === 'users' && (
                        <div className={styles.module}>
                            <div className={styles.moduleHeader}>
                                <h2 className={styles.moduleTitle}>Üye Yönetimi</h2>
                                <input type="text" placeholder="Üye adıyla ara..." className={styles.searchInput} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                            </div>
                            <div className={styles.tableContainer}>
                                <table className={styles.table}>
                                    <thead><tr><th>Ad Soyad</th><th>Telefon</th><th>E-posta</th><th>Rol</th><th>İşlemler</th></tr></thead>
                                    <tbody>
                                        {filteredUsers.map(user => (
                                            <tr key={user.id}>
                                                <td>{user.fullName}</td>
                                                <td>{user.phoneNumber || '-'}</td>
                                                <td>{user.email}</td>
                                                <td>
                                                    <span className={`${styles.roleBadge} ${user.isAdmin ? styles.adminRole : user.role === 'instructor' ? styles.instructorRole : styles.memberRole}`}>
                                                        {user.isAdmin ? 'Admin' : user.role === 'instructor' ? 'Eğitmen' : 'Üye'}
                                                    </span>
                                                </td>
                                                <td className={styles.actionsCell}>
                                                    <button onClick={() => setAssignModal({ isOpen: true, user: user })} className={`${styles.actionButton} ${styles.assignButton}`}>Paket Ekle</button>
                                                    <button onClick={() => setManageModal({ isOpen: true, user: user })} className={`${styles.actionButton} ${styles.manageButton}`}>Yönet</button>
                                                    <button onClick={() => handleSetInstructorStatusRequest(user)} className={`${styles.actionButton} ${user.role === 'instructor' ? styles.removeInstructorButton : styles.makeInstructorButton}`}>{user.role === 'instructor' ? 'Eğitmenliği Al' : 'Eğitmen Yap'}</button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                    
                    {view === 'classes' && (
                           <div className={styles.module}>
                                <div className={styles.moduleHeader}>
                                    <h2 className={styles.moduleTitle}>Ders Yönetimi</h2>
                                    <div className={styles.filtersWrapper}>
                                        <div className={styles.branchSelector}>
                                            <button onClick={() => setFilterBranch('Tümü')} className={filterBranch === 'Tümü' ? styles.activeBranchButton : styles.branchButton}>Tümü</button>
                                            {branches.map(b => <button key={b.id} onClick={() => setFilterBranch(b.name)} className={filterBranch === b.name ? styles.activeBranchButton : styles.branchButton}>{b.name}</button>)}
                                        </div>
                                        <div className={styles.toggleContainer}>
                                            <label htmlFor="show-past">Tamamlanan Dersleri Göster</label>
                                            <input type="checkbox" id="show-past" checked={showPastClasses} onChange={(e) => setShowPastClasses(e.target.checked)} />
                                        </div>
                                        <div className={styles.dateFilter}>
                                            <input type="date" value={filterDate} onChange={(e) => setFilterDate(e.target.value)} />
                                            {filterDate && <button onClick={() => setFilterDate('')} className={styles.clearFilterButton}>Filtreyi Temizle</button>}
                                        </div>
                                        {(currentUser.role === 'instructor' || currentUser.isAdmin) && (
                                            <div className={styles.toggleContainer}>
                                                <label htmlFor="show-only-my-classes">Sadece Benim Derslerim</label>
                                                <input type="checkbox" id="show-only-my-classes" checked={showOnlyMyClasses} onChange={(e) => setShowOnlyMyClasses(e.target.checked)} />
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className={styles.tableContainer}>
                                    <table className={styles.table}>
                                        <thead><tr><th>Durum</th><th>Şube</th><th>Ders Adı</th><th>Eğitmen</th><th>Tarih</th><th>Katılımcı Sayısı</th><th>İşlemler</th></tr></thead>
                                        <tbody>
                                            {filteredClasses.map(cls => {
                                                const nowInTurkey = toZonedTime(new Date(), timeZone);
                                                const classEndTime = new Date((cls.classDateTime?.seconds || 0) * 1000 + (cls.duration || 0) * 60000);
                                                const isPast = classEndTime < nowInTurkey;
                                                const isNoShow = cls.classStatus === 'instructor_no_show';
                                                return (
                                                    <tr key={cls.id} className={`${isPast ? styles.pastClassRow : ''} ${isNoShow ? styles.noShowRow : ''}`}>
                                                        <td>
                                                            {isNoShow ? <span className={`${styles.statusBadge} ${styles.noShowBadge}`}>Eğitmen Gelmedi</span> : isPast ? <span className={`${styles.statusBadge} ${styles.completedBadge}`}>Tamamlandı</span> : <span className={`${styles.statusBadge} ${styles.upcomingBadge}`}>Yaklaşan</span>}
                                                        </td>
                                                        <td>{cls.branch || 'N/A'}</td>
                                                        <td>{cls.title}</td>
                                                        <td>{cls.instructorName}</td>
                                                        <td>{cls.classDateTime && typeof cls.classDateTime.toDate === 'function' ? cls.classDateTime.toDate().toLocaleString('tr-TR') : 'Geçersiz Tarih'}</td>
                                                        <td>{(cls.attendees?.length || 0)} / {cls.capacity}</td>
                                                        <td className={styles.actionsCell}>
                                                            <button onClick={() => handleViewAttendees(cls)} className={`${styles.actionButton} ${styles.viewButton}`}>Katılımcıları Gör</button>
                                                            <button onClick={() => handleEditClassRequest(cls)} className={`${styles.actionButton} ${styles.editButton}`}>Düzenle</button>
                                                            <button onClick={() => handleDeleteClassRequest(cls)} className={`${styles.actionButton} ${styles.deleteButton}`}>Sil</button>
                                                            {isPast && <button onClick={() => handleMarkInstructorNoShowRequest(cls)} className={`${styles.actionButton} ${isNoShow ? styles.viewButton : styles.noShowButton}`}>{isNoShow ? 'Geri Al' : 'Gelmedi İşaretle'}</button>}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                    )}
                    
                    {view === 'bulkBooking' && (
                        <div className={styles.module}>
                            <div className={styles.moduleHeader}>
                                <h2 className={styles.moduleTitle}>Üye İçin Toplu Rezervasyon Oluştur</h2>
                            </div>
                            <AdminBulkBooking />
                        </div>
                    )}
                    
                    {view === 'branches' && (
                        <div className={styles.module}>
                            <h2 className={styles.moduleTitle}>Şube Yönetimi</h2>
                            <div className={styles.branchList}>
                                {branches.map(b => (
                                    <div key={b.id} className={styles.branchItem}>
                                        <span>{b.name}</span>
                                        <button onClick={() => handleDeleteBranchRequest(b)} className={`${styles.actionButton} ${styles.deleteButton}`}>Sil</button>
                                    </div>
                                ))}
                            </div>
                            <form onSubmit={handleAddBranch} className={styles.addBranchForm}>
                                <input 
                                    type="text" 
                                    value={newBranchName} 
                                    onChange={(e) => setNewBranchName(e.target.value)}
                                    placeholder="Yeni şube adı"
                                    className={styles.searchInput}
                                />
                                <button type="submit" className={`${styles.actionButton} ${styles.assignButton}`}>Ekle</button>
                            </form>
                            <hr style={{ margin: '20px 0', border: 'none', borderTop: '1px solid #444' }} />
                            <h2 className={styles.moduleTitle}>Ders Tipi Yönetimi</h2>
                            <div className={styles.branchList}>
                                {classTypes.map(ct => (
                                    <div key={ct.id} className={styles.branchItem}>
                                        <span>{ct.name} ({ct.defaultCapacity} Kişi)</span>
                                        <button onClick={() => handleDeleteClassTypeRequest(ct)} className={`${styles.actionButton} ${styles.deleteButton}`}>Sil</button>
                                    </div>
                                ))}
                            </div>
                            <form onSubmit={handleAddClassType} className={styles.addBranchForm}>
                                <input 
                                    type="text" 
                                    value={newClassTypeName} 
                                    onChange={(e) => setNewClassTypeName(e.target.value)}
                                    placeholder="Yeni ders tipi adı"
                                    className={styles.searchInput}
                                    required
                                />
                                <input
                                    type="number"
                                    value={newClassTypeCapacity}
                                    onChange={(e) => setNewClassTypeCapacity(e.target.value)}
                                    placeholder="Varsayılan kapasite"
                                    className={styles.searchInput}
                                    min="1"
                                    required
                                />
                                <button type="submit" className={`${styles.actionButton} ${styles.assignButton}`}>Ekle</button>
                            </form>
                        </div>
                    )}

                    {view === 'create' && (
                        <div className={styles.createClassContainer}>
                            <div className={styles.module}>
                                <h2 className={styles.moduleTitle}>Otomatik Oluşturucu</h2>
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
                                        <div className={styles.formGroup}><label>Eğitmen</label><select value={selectedInstructorId} onChange={e => setSelectedInstructorId(e.target.value)} required>{instructors.map(i => <option key={i.id} value={i.id}>{i.fullName}</option>)}</select></div>
                                    </div>
                                    <div className={styles.formGroup}>
                                        <label>Uygulanacak Saatler (Virgülle ayırın)</label>
                                        <input type="text" value={classTimes} onChange={e => setClassTimes(e.target.value)} placeholder="Örn: 10:00, 18:00, 19:30" required />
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
                                        <div className={styles.formGroup}><label>Eğitmen</label>
                                            <select value={manualInstructorId} onChange={(e) => setManualInstructorId(e.target.value)} required>
                                                {instructors.map(i => <option key={i.id} value={i.id}>{i.fullName}</option>)}
                                            </select>
                                        </div>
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

                    {view === 'reports' && (
                        <ReportsTab instructors={instructors} onShowNotification={onShowNotification} />
                    )}
                </div>
            </div>
        </>
    );
};

export default AdminDashboard;