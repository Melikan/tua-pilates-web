const functions = require("firebase-functions");
const admin = require("firebase-admin");

// Firebase Admin SDK'sını başlat
admin.initializeApp();

/**
 * Bir kullanıcı Firestore'dan silindiğinde,
 * bu fonksiyon tetiklenir ve ilgili kullanıcıyı
 * Firebase Authentication'dan da siler.
 */
exports.onUserDeleted = functions.firestore
  .document("users/{userId}")
  .onDelete(async (snap, context) => {
    const userId = context.params.userId;
    console.log(`Firestore'dan silinen kullanıcı ID'si: ${userId}. Auth'tan siliniyor.`);

    try {
      await admin.auth().deleteUser(userId);
      console.log(`Auth'tan kullanıcı başarıyla silindi: ${userId}`);
      return null;
    } catch (error) {
      console.error(`Auth'tan kullanıcı silinirken hata oluştu: ${userId}`, error);
      return null;
    }
  });