import React, { useState, useEffect } from 'react';
import styles from './ReportsTab.module.css';
import { collection, query, where, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '../firebase';

const ReportsTab = ({ instructors, users }) => {
    const [selectedInstructorId, setSelectedInstructorId] = useState('');
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [reportData, setReportData] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        // Eğitmen listesi yüklendiğinde varsayılan olarak ilk eğitmeni seç
        if (instructors.length > 0 && !selectedInstructorId) {
            setSelectedInstructorId(instructors[0].id);
        }
    }, [instructors, selectedInstructorId]);

    const generateReport = async () => {
        if (!selectedInstructorId) {
            alert('Lütfen bir eğitmen seçin.');
            return;
        }
        setLoading(true);
        setReportData(null);

        try {
            const startDate = new Date(selectedYear, selectedMonth - 1, 1);
            const endDate = new Date(selectedYear, selectedMonth, 0, 23, 59, 59);

            // Seçilen eğitmenin o ayki derslerini çek
            const classesQuery = query(
                collection(db, 'classes'),
                where('instructorId', '==', selectedInstructorId),
                where('classDateTime', '>=', Timestamp.fromDate(startDate)),
                where('classDateTime', '<=', Timestamp.fromDate(endDate))
            );

            const classSnapshots = await getDocs(classesQuery);
            const monthlyClasses = classSnapshots.docs.map(doc => ({ id: doc.id, ...doc.data() }));

            let totalAttendees = 0;
            let totalRevenue = 0;
            let instructorNoShowCount = 0;

            // Derslere katılan her bir öğrencinin paket bilgilerini toplu olarak çekmek için
            const allAttendeeIds = [...new Set(monthlyClasses.flatMap(cls => cls.attendees || []))];
            const userPackages = {};

            if (allAttendeeIds.length > 0) {
                // Firestore 'in' sorgusu 30 elemanla sınırlı olduğu için gerekirse parçalara bölmek gerekir.
                // Şimdilik basit halini yapıyoruz.
                const usersQuery = query(collection(db, 'users'), where('__name__', 'in', allAttendeeIds));
                const userSnapshots = await getDocs(usersQuery);
                userSnapshots.forEach(doc => {
                    userPackages[doc.id] = doc.data().packages || [];
                });
            }

            monthlyClasses.forEach(cls => {
                totalAttendees += cls.attendees?.length || 0;
                if (cls.classStatus === 'instructor_no_show') {
                    instructorNoShowCount++;
                }

                // Finansal hesaplama
                cls.attendees?.forEach(attendeeId => {
                    const packages = userPackages[attendeeId] || [];
                    const activePackage = packages
                        .sort((a, b) => a.expiryDate.seconds - b.expiryDate.seconds)
                        .find(p => p.price && p.classesAssigned > 0);
                    
                    if (activePackage) {
                        const costPerClass = activePackage.price / activePackage.classesAssigned;
                        totalRevenue += costPerClass;
                    }
                });
            });

            setReportData({
                totalClasses: monthlyClasses.length,
                totalAttendees: totalAttendees,
                instructorNoShowCount: instructorNoShowCount,
                totalRevenue: totalRevenue,
            });

        } catch (error) {
            console.error("Rapor oluşturulurken hata:", error);
            alert("Rapor oluşturulurken bir hata oluştu.");
        } finally {
            setLoading(false);
        }
    };

    const months = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
    const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);

    return (
        <div className={styles.container}>
            <div className={styles.filters}>
                <div className={styles.filterGroup}>
                    <label>Eğitmen Seçin</label>
                    <select value={selectedInstructorId} onChange={e => setSelectedInstructorId(e.target.value)}>
                        {instructors.map(inst => <option key={inst.id} value={inst.id}>{inst.fullName}</option>)}
                    </select>
                </div>
                <div className={styles.filterGroup}>
                    <label>Ay Seçin</label>
                    <select value={selectedMonth} onChange={e => setSelectedMonth(Number(e.target.value))}>
                        {months.map((month, index) => <option key={index} value={index + 1}>{month}</option>)}
                    </select>
                </div>
                <div className={styles.filterGroup}>
                    <label>Yıl Seçin</label>
                    <select value={selectedYear} onChange={e => setSelectedYear(Number(e.target.value))}>
                        {years.map(year => <option key={year} value={year}>{year}</option>)}
                    </select>
                </div>
                <button onClick={generateReport} disabled={loading} className={styles.reportButton}>
                    {loading ? 'Oluşturuluyor...' : 'Rapor Oluştur'}
                </button>
            </div>

            {reportData && (
                <div className={styles.reportResults}>
                    <div className={styles.widget}>
                        <h2>Toplam Verilen Ders</h2>
                        <div className={styles.widgetValue}>{reportData.totalClasses}</div>
                    </div>
                    <div className={styles.widget}>
                        <h2>Toplam Katılımcı</h2>
                        <div className={styles.widgetValue}>{reportData.totalAttendees}</div>
                    </div>
                    <div className={styles.widget}>
                        <h2>Eğitmen Gelmediği Ders</h2>
                        <div className={`${styles.widgetValue} ${reportData.instructorNoShowCount > 0 ? styles.dangerValue : ''}`}>
                            {reportData.instructorNoShowCount}
                        </div>
                    </div>
                    <div className={styles.widget}>
                        <h2>Oluşturulan Ciro (Yaklaşık)</h2>
                        <div className={styles.widgetValue}>{reportData.totalRevenue.toFixed(2)} TL</div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ReportsTab;
