// Import Firebase modules
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-app.js";
import { 
    getAuth, 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword, 
    signOut, 
    onAuthStateChanged,
    updateProfile,
    sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-auth.js";

import { 
    getDatabase, 
    ref, 
    set, 
    get, 
    update, 
    remove, 
    push,
    onValue,
    query,
    orderByChild,
    equalTo,
    limitToLast,
    limitToFirst
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-database.js";

// Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyBsX_FmBVY_eZhK-LAk0ZvNe0hWRMwNEkM",
    authDomain: "light-347df.firebaseapp.com",
    databaseURL: "https://light-347df-default-rtdb.firebaseio.com",
    projectId: "light-347df",
    storageBucket: "light-347df.firebasestorage.app",
    messagingSenderId: "223859630820",
    appId: "1:223859630820:web:2861e108b8f71fa39402f1",
    measurementId: "G-QWN2XK74XC"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
const auth = getAuth(app);
const database = getDatabase(app);

// ====== Authentication Functions ======
export {
    auth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    updateProfile,
    sendPasswordResetEmail
};

// ====== Database Functions ======
export {
    database,
    ref,
    set,
    get,
    update,
    remove,
    push,
    onValue,
    query,
    orderByChild,
    equalTo,
    limitToLast,
    limitToFirst
};

// ====== Admin Management Functions ======

/**
 * التحقق إذا كان المستخدم مشرفاً
 * @param {string} userId - معرف المستخدم
 * @returns {Promise<boolean>} - true إذا كان مشرفاً
 */
export async function checkAdminAccess(userId) {
    try {
        const adminRef = ref(database, `admins/${userId}`);
        const snapshot = await get(adminRef);
        return snapshot.exists();
    } catch (error) {
        console.error('❌ خطأ في التحقق من صلاحيات المشرف:', error);
        return false;
    }
}

/**
 * إضافة مشرف جديد
 * @param {string} userId - معرف المستخدم
 * @param {Object} adminData - بيانات المشرف
 * @returns {Promise<boolean>} - true إذا تمت الإضافة بنجاح
 */
export async function addAdmin(userId, adminData) {
    try {
        // التحقق إذا كان المستخدم موجوداً في قاعدة البيانات
        const userRef = ref(database, `users/${userId}`);
        const userSnapshot = await get(userRef);
        
        if (!userSnapshot.exists()) {
            console.error('❌ المستخدم غير موجود في قاعدة البيانات');
            return false;
        }
        
        const adminRef = ref(database, `admins/${userId}`);
        await set(adminRef, {
            ...adminData,
            addedAt: Date.now(),
            addedBy: auth.currentUser?.uid || 'system',
            userId: userId,
            userEmail: userSnapshot.val().email || ''
        });
        
        console.log('✅ تمت إضافة المشرف بنجاح:', userId);
        return true;
    } catch (error) {
        console.error('❌ خطأ في إضافة المشرف:', error);
        return false;
    }
}

/**
 * إزالة مشرف
 * @param {string} userId - معرف المشرف المراد إزالته
 * @returns {Promise<boolean>} - true إذا تمت الإزالة بنجاح
 */
export async function removeAdmin(userId) {
    try {
        const adminRef = ref(database, `admins/${userId}`);
        await remove(adminRef);
        console.log('✅ تمت إزالة المشرف بنجاح:', userId);
        return true;
    } catch (error) {
        console.error('❌ خطأ في إزالة المشرف:', error);
        return false;
    }
}

/**
 * الحصول على قائمة جميع المشرفين
 * @returns {Promise<Array>} - مصفوفة تحتوي على بيانات جميع المشرفين
 */
export async function getAdminsList() {
    try {
        const adminsRef = ref(database, 'admins');
        const snapshot = await get(adminsRef);
        
        if (snapshot.exists()) {
            const admins = Object.entries(snapshot.val()).map(([id, data]) => ({
                id,
                ...data
            }));
            
            // الحصول على بيانات المستخدمين للمشرفين
            for (let admin of admins) {
                if (admin.userId) {
                    const userRef = ref(database, `users/${admin.userId}`);
                    const userSnapshot = await get(userRef);
                    if (userSnapshot.exists()) {
                        admin.userData = userSnapshot.val();
                    }
                }
            }
            
            return admins;
        }
        return [];
    } catch (error) {
        console.error('❌ خطأ في جلب قائمة المشرفين:', error);
        return [];
    }
}

/**
 * تحديث بيانات مشرف
 * @param {string} userId - معرف المشرف
 * @param {Object} updates - البيانات المحدثة
 * @returns {Promise<boolean>} - true إذا تم التحديث بنجاح
 */
export async function updateAdmin(userId, updates) {
    try {
        const adminRef = ref(database, `admins/${userId}`);
        await update(adminRef, {
            ...updates,
            updatedAt: Date.now()
        });
        console.log('✅ تم تحديث بيانات المشرف بنجاح:', userId);
        return true;
    } catch (error) {
        console.error('❌ خطأ في تحديث بيانات المشرف:', error);
        return false;
    }
}

// ====== User Management Functions ======

/**
 * الحصول على بيانات مستخدم
 * @param {string} userId - معرف المستخدم
 * @returns {Promise<Object|null>} - بيانات المستخدم أو null إذا لم يوجد
 */
export async function getUserData(userId) {
    try {
        const userRef = ref(database, `users/${userId}`);
        const snapshot = await get(userRef);
        
        if (snapshot.exists()) {
            return {
                id: userId,
                ...snapshot.val()
            };
        }
        return null;
    } catch (error) {
        console.error('❌ خطأ في جلب بيانات المستخدم:', error);
        return null;
    }
}

/**
 * تحديث بيانات مستخدم
 * @param {string} userId - معرف المستخدم
 * @param {Object} updates - البيانات المحدثة
 * @returns {Promise<boolean>} - true إذا تم التحديث بنجاح
 */
export async function updateUserData(userId, updates) {
    try {
        const userRef = ref(database, `users/${userId}`);
        await update(userRef, {
            ...updates,
            updatedAt: Date.now()
        });
        console.log('✅ تم تحديث بيانات المستخدم بنجاح:', userId);
        return true;
    } catch (error) {
        console.error('❌ خطأ في تحديث بيانات المستخدم:', error);
        return false;
    }
}

/**
 * البحث عن مستخدمين
 * @param {string} searchTerm - مصطلح البحث
 * @param {string} field - الحقل المراد البحث فيه (name, email, userId, id)
 * @returns {Promise<Array>} - مصفوفة تحتوي على نتائج البحث
 */
export async function searchUsers(searchTerm, field = 'name') {
    try {
        const usersRef = ref(database, 'users');
        const snapshot = await get(usersRef);
        
        if (!snapshot.exists()) {
            return [];
        }
        
        const users = snapshot.val();
        const results = [];
        
        Object.entries(users).forEach(([id, userData]) => {
            const value = userData[field];
            if (value && value.toString().toLowerCase().includes(searchTerm.toLowerCase())) {
                results.push({
                    id,
                    ...userData
                });
            }
        });
        
        return results;
    } catch (error) {
        console.error('❌ خطأ في البحث عن المستخدمين:', error);
        return [];
    }
}

// ====== Order Management Functions ======

/**
 * الحصول على جميع الطلبات
 * @param {number} limit - عدد الطلبات (0 لجميع الطلبات)
 * @returns {Promise<Array>} - مصفوفة تحتوي على جميع الطلبات
 */
export async function getAllOrders(limit = 0) {
    try {
        const ordersRef = ref(database, 'orders');
        const snapshot = await get(ordersRef);
        
        if (!snapshot.exists()) {
            return [];
        }
        
        let orders = Object.entries(snapshot.val()).map(([id, order]) => ({
            id,
            ...order
        }));
        
        // ترتيب حسب التاريخ (الأحدث أولاً)
        orders.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        
        // تحديد الحد الأقصى إذا كان محدداً
        if (limit > 0 && orders.length > limit) {
            orders = orders.slice(0, limit);
        }
        
        return orders;
    } catch (error) {
        console.error('❌ خطأ في جلب الطلبات:', error);
        return [];
    }
}

/**
 * الحصول على طلبات مستخدم معين
 * @param {string} userId - معرف المستخدم
 * @returns {Promise<Array>} - مصفوفة تحتوي على طلبات المستخدم
 */
export async function getUserOrders(userId) {
    try {
        const ordersRef = ref(database, 'orders');
        const snapshot = await get(ordersRef);
        
        if (!snapshot.exists()) {
            return [];
        }
        
        const orders = [];
        Object.entries(snapshot.val()).forEach(([id, order]) => {
            if (order.userId === userId || order.userEmail === userId) {
                orders.push({
                    id,
                    ...order
                });
            }
        });
        
        // ترتيب حسب التاريخ (الأحدث أولاً)
        orders.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        
        return orders;
    } catch (error) {
        console.error('❌ خطأ في جلب طلبات المستخدم:', error);
        return [];
    }
}

/**
 * تحديث حالة طلب
 * @param {string} orderId - معرف الطلب
 * @param {string} status - الحالة الجديدة
 * @param {string} notes - ملاحظات إضافية
 * @returns {Promise<boolean>} - true إذا تم التحديث بنجاح
 */
export async function updateOrderStatus(orderId, status, notes = '') {
    try {
        const orderRef = ref(database, `orders/${orderId}`);
        
        const updates = {
            status: status,
            updatedAt: Date.now(),
            adminUpdated: auth.currentUser?.uid || 'system'
        };
        
        if (notes) {
            updates.adminNotes = notes;
        }
        
        await update(orderRef, updates);
        console.log('✅ تم تحديث حالة الطلب بنجاح:', orderId);
        return true;
    } catch (error) {
        console.error('❌ خطأ في تحديث حالة الطلب:', error);
        return false;
    }
}

// ====== Product Management Functions ======

/**
 * الحصول على جميع المنتجات
 * @returns {Promise<Array>} - مصفوفة تحتوي على جميع المنتجات
 */
export async function getAllProducts() {
    try {
        const productsRef = ref(database, 'products');
        const snapshot = await get(productsRef);
        
        if (!snapshot.exists()) {
            return [];
        }
        
        const products = Object.entries(snapshot.val()).map(([id, product]) => ({
            id,
            ...product
        }));
        
        return products;
    } catch (error) {
        console.error('❌ خطأ في جلب المنتجات:', error);
        return [];
    }
}

/**
 * إضافة منتج جديد
 * @param {Object} productData - بيانات المنتج
 * @returns {Promise<string|null>} - معرف المنتج الجديد أو null إذا فشلت العملية
 */
export async function addProduct(productData) {
    try {
        const productsRef = ref(database, 'products');
        const newProductRef = push(productsRef);
        
        const product = {
            ...productData,
            id: newProductRef.key,
            createdAt: Date.now(),
            isActive: productData.isActive !== undefined ? productData.isActive : true
        };
        
        await set(newProductRef, product);
        console.log('✅ تمت إضافة المنتج بنجاح:', newProductRef.key);
        return newProductRef.key;
    } catch (error) {
        console.error('❌ خطأ في إضافة المنتج:', error);
        return null;
    }
}

/**
 * تحديث منتج
 * @param {string} productId - معرف المنتج
 * @param {Object} updates - البيانات المحدثة
 * @returns {Promise<boolean>} - true إذا تم التحديث بنجاح
 */
export async function updateProduct(productId, updates) {
    try {
        const productRef = ref(database, `products/${productId}`);
        await update(productRef, {
            ...updates,
            updatedAt: Date.now()
        });
        console.log('✅ تم تحديث المنتج بنجاح:', productId);
        return true;
    } catch (error) {
        console.error('❌ خطأ في تحديث المنتج:', error);
        return false;
    }
}

/**
 * حذف منتج
 * @param {string} productId - معرف المنتج
 * @returns {Promise<boolean>} - true إذا تم الحذف بنجاح
 */
export async function deleteProduct(productId) {
    try {
        const productRef = ref(database, `products/${productId}`);
        await remove(productRef);
        console.log('✅ تم حذف المنتج بنجاح:', productId);
        return true;
    } catch (error) {
        console.error('❌ خطأ في حذف المنتج:', error);
        return false;
    }
}

// ====== Statistics Functions ======

/**
 * الحصول على إحصائيات النظام
 * @returns {Promise<Object>} - إحصائيات النظام
 */
export async function getSystemStats() {
    try {
        const [usersSnapshot, ordersSnapshot, paymentsSnapshot] = await Promise.all([
            get(ref(database, 'users')),
            get(ref(database, 'orders')),
            get(ref(database, 'paymentRequests'))
        ]);
        
        let totalUsers = 0;
        let totalOrders = 0;
        let totalRevenue = 0;
        let activeUsers = 0;
        let todayOrders = 0;
        let todayRevenue = 0;
        
        const today = new Date().toDateString();
        
        // إحصاء المستخدمين
        if (usersSnapshot.exists()) {
            const users = usersSnapshot.val();
            totalUsers = Object.keys(users).length;
            
            // المستخدمين النشطين (آخر دخول خلال 24 ساعة)
            const twentyFourHoursAgo = Date.now() - (24 * 60 * 60 * 1000);
            activeUsers = Object.values(users).filter(user => 
                user.lastLogin && user.lastLogin > twentyFourHoursAgo
            ).length;
        }
        
        // إحصاء الطلبات والإيرادات
        if (ordersSnapshot.exists()) {
            const orders = ordersSnapshot.val();
            totalOrders = Object.keys(orders).length;
            
            Object.values(orders).forEach(order => {
                if (order.price && order.status === 'completed') {
                    totalRevenue += order.price;
                    
                    // الطلبات اليومية
                    if (order.timestamp) {
                        const orderDate = new Date(order.timestamp).toDateString();
                        if (orderDate === today) {
                            todayOrders++;
                            todayRevenue += order.price;
                        }
                    }
                }
            });
        }
        
        // إحصاء شحنات الرصيد
        if (paymentsSnapshot.exists()) {
            const payments = paymentsSnapshot.val();
            
            Object.values(payments).forEach(payment => {
                if (payment.amount && payment.status === 'completed') {
                    totalRevenue += payment.amount;
                    
                    // الشحنات اليومية
                    if (payment.timestamp) {
                        const paymentDate = new Date(payment.timestamp).toDateString();
                        if (paymentDate === today) {
                            todayRevenue += payment.amount;
                        }
                    }
                }
            });
        }
        
        return {
            totalUsers,
            activeUsers,
            totalOrders,
            todayOrders,
            totalRevenue: parseFloat(totalRevenue.toFixed(2)),
            todayRevenue: parseFloat(todayRevenue.toFixed(2)),
            averageOrderValue: totalOrders > 0 ? parseFloat((totalRevenue / totalOrders).toFixed(2)) : 0
        };
    } catch (error) {
        console.error('❌ خطأ في جلب إحصائيات النظام:', error);
        return {
            totalUsers: 0,
            activeUsers: 0,
            totalOrders: 0,
            todayOrders: 0,
            totalRevenue: 0,
            todayRevenue: 0,
            averageOrderValue: 0
        };
    }
}

/**
 * الحصول على إحصائيات الإيرادات لفترة محددة
 * @param {number} days - عدد الأيام (7, 30, 90)
 * @returns {Promise<Array>} - إحصائيات الإيرادات اليومية
 */
export async function getRevenueStats(days = 30) {
    try {
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);
        
        const ordersRef = ref(database, 'orders');
        const paymentsRef = ref(database, 'paymentRequests');
        
        const [ordersSnapshot, paymentsSnapshot] = await Promise.all([
            get(ordersRef),
            get(paymentsRef)
        ]);
        
        // تهيئة المصفوفة بالأيام
        const revenueByDay = [];
        for (let i = days - 1; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dateString = date.toLocaleDateString('ar-SA', { month: 'short', day: 'numeric' });
            
            revenueByDay.push({
                date: dateString,
                revenue: 0,
                orders: 0
            });
        }
        
        // معالجة الطلبات
        if (ordersSnapshot.exists()) {
            const orders = ordersSnapshot.val();
            Object.values(orders).forEach(order => {
                if (order.price && order.status === 'completed' && order.timestamp) {
                    const orderDate = new Date(order.timestamp);
                    
                    if (orderDate >= startDate && orderDate <= endDate) {
                        const dayIndex = Math.floor((orderDate - startDate) / (1000 * 60 * 60 * 24));
                        
                        if (dayIndex >= 0 && dayIndex < days) {
                            revenueByDay[dayIndex].revenue += order.price;
                            revenueByDay[dayIndex].orders++;
                        }
                    }
                }
            });
        }
        
        // معالجة الشحنات
        if (paymentsSnapshot.exists()) {
            const payments = paymentsSnapshot.val();
            Object.values(payments).forEach(payment => {
                if (payment.amount && payment.status === 'completed' && payment.timestamp) {
                    const paymentDate = new Date(payment.timestamp);
                    
                    if (paymentDate >= startDate && paymentDate <= endDate) {
                        const dayIndex = Math.floor((paymentDate - startDate) / (1000 * 60 * 60 * 24));
                        
                        if (dayIndex >= 0 && dayIndex < days) {
                            revenueByDay[dayIndex].revenue += payment.amount;
                        }
                    }
                }
            });
        }
        
        return revenueByDay;
    } catch (error) {
        console.error('❌ خطأ في جلب إحصائيات الإيرادات:', error);
        return [];
    }
}

// ====== Utility Functions ======

/**
 * تسجيل نشاط في النظام
 * @param {string} action - نوع النشاط
 * @param {string} details - تفاصيل النشاط
 * @param {string} userId - معرف المستخدم (اختياري)
 */
export async function logActivity(action, details, userId = null) {
    try {
        const activityRef = ref(database, 'systemLogs');
        const newActivityRef = push(activityRef);
        
        await set(newActivityRef, {
            id: newActivityRef.key,
            action,
            details,
            userId: userId || auth.currentUser?.uid || 'system',
            timestamp: Date.now(),
            userAgent: navigator.userAgent
        });
    } catch (error) {
        console.error('❌ خطأ في تسجيل النشاط:', error);
    }
}

/**
 * إنشاء معرف فريد
 * @returns {string} - معرف فريد
 */
export function generateUniqueId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

/**
 * تنسيق التاريخ
 * @param {number} timestamp - الطابع الزمني
 * @returns {string} - التاريخ المنسق
 */
export function formatDate(timestamp) {
    if (!timestamp) return 'غير محدد';
    
    const date = new Date(timestamp);
    return date.toLocaleString('ar-SA', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

/**
 * حساب الفترة الزمنية المنقضية
 * @param {number} timestamp - الطابع الزمني
 * @returns {string} - الفترة المنقضية (مثل "منذ 5 دقائق")
 */
export function getTimeAgo(timestamp) {
    if (!timestamp) return 'غير معروف';
    
    const now = Date.now();
    const diff = now - timestamp;
    
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (seconds < 60) return 'الآن';
    if (minutes < 60) return `قبل ${minutes} دقيقة`;
    if (hours < 24) return `قبل ${hours} ساعة`;
    if (days < 7) return `قبل ${days} يوم`;
    
    return formatDate(timestamp);
}

// ====== System Initialization ======

/**
 * تهيئة النظام (يمكن استدعاؤها عند بدء التشغيل)
 */
export async function initializeSystem() {
    try {
        // التحقق من إعدادات النظام الأساسية
        const settingsRef = ref(database, 'systemSettings');
        const settingsSnapshot = await get(settingsRef);
        
        if (!settingsSnapshot.exists()) {
            // إعدادات النظام الافتراضية
            const defaultSettings = {
                siteName: 'Light.gm',
                siteUrl: 'https://light.gm',
                contactEmail: 'support@light.gm',
                contactPhone: '+249117449607',
                currency: 'USD',
                timezone: 'Africa/Khartoum',
                maintenanceMode: false,
                registrationEnabled: true,
                maxLoginAttempts: 5,
                sessionTimeout: 3600, // ثانية
                createdAt: Date.now(),
                updatedAt: Date.now()
            };
            
            await set(settingsRef, defaultSettings);
            console.log('✅ تم إنشاء إعدادات النظام الافتراضية');
        }
        
        // التحقق من وجود قائمة المشرفين
        const adminsRef = ref(database, 'admins');
        const adminsSnapshot = await get(adminsRef);
        
        if (!adminsSnapshot.exists()) {
            console.log('⚠️ لا يوجد مشرفين في النظام');
        }
        
        // تسجيل بدء تشغيل النظام
        await logActivity('system_start', 'تم بدء تشغيل النظام');
        
        console.log('✅ تم تهيئة النظام بنجاح');
        return true;
    } catch (error) {
        console.error('❌ خطأ في تهيئة النظام:', error);
        return false;
    }
}

/**
 * التحقق من صحة الإعدادات وإصلاحها إذا لزم
 */
export async function checkAndFixSettings() {
    try {
        const settingsRef = ref(database, 'systemSettings');
        const snapshot = await get(settingsRef);
        
        if (!snapshot.exists()) {
            return initializeSystem();
        }
        
        const settings = snapshot.val();
        const requiredFields = ['siteName', 'currency', 'contactEmail'];
        let needsUpdate = false;
        
        // التحقق من وجود الحقول المطلوبة
        for (const field of requiredFields) {
            if (!settings[field]) {
                needsUpdate = true;
                break;
            }
        }
        
        if (needsUpdate) {
            const updatedSettings = {
                ...settings,
                siteName: settings.siteName || 'Light.gm',
                currency: settings.currency || 'USD',
                contactEmail: settings.contactEmail || 'support@light.gm',
                updatedAt: Date.now()
            };
            
            await set(settingsRef, updatedSettings);
            console.log('✅ تم تحديث إعدادات النظام');
        }
        
        return true;
    } catch (error) {
        console.error('❌ خطأ في التحقق من الإعدادات:', error);
        return false;
    }
}

// ====== Export all functions ======
export default {
    // Firebase core
    auth,
    database,
    
    // Authentication
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    updateProfile,
    sendPasswordResetEmail,
    
    // Database operations
    ref,
    set,
    get,
    update,
    remove,
    push,
    onValue,
    query,
    orderByChild,
    equalTo,
    limitToLast,
    limitToFirst,
    
    // Admin management
    checkAdminAccess,
    addAdmin,
    removeAdmin,
    getAdminsList,
    updateAdmin,
    
    // User management
    getUserData,
    updateUserData,
    searchUsers,
    
    // Order management
    getAllOrders,
    getUserOrders,
    updateOrderStatus,
    
    // Product management
    getAllProducts,
    addProduct,
    updateProduct,
    deleteProduct,
    
    // Statistics
    getSystemStats,
    getRevenueStats,
    
    // Utilities
    logActivity,
    generateUniqueId,
    formatDate,
    getTimeAgo,
    
    // System
    initializeSystem,
    checkAndFixSettings
};