import { database, ref, get, set, update, remove } from './firebase-config.js';
import { showNotification } from './Lightadmin.js';

// إدارة نظام المستخدمين المتقدم
class AdminUsers {
    constructor() {
        this.users = [];
        this.userStats = {};
        this.initAdvancedUsersSystem();
    }
    
    async initAdvancedUsersSystem() {
        await this.loadAllUsers();
        this.setupAdvancedUsersUI();
    }
    
    // تحميل جميع المستخدمين
    async loadAllUsers() {
        try {
            const usersRef = ref(database, 'users');
            const snapshot = await get(usersRef);
            
            if (snapshot.exists()) {
                this.users = Object.entries(snapshot.val()).map(([id, data]) => ({
                    id,
                    ...data
                }));
            }
            
            await this.calculateUserStats();
            
        } catch (error) {
            console.error('❌ خطأ في تحميل المستخدمين:', error);
        }
    }
    
    // حساب إحصائيات المستخدمين
    async calculateUserStats() {
        this.userStats = {
            total: this.users.length,
            active: this.users.filter(u => this.isUserActive(u)).length,
            newToday: this.users.filter(u => this.isUserNewToday(u)).length,
            vip: this.users.filter(u => (u.level || 0) >= 3).length,
            totalBalance: this.users.reduce((sum, u) => sum + (u.balance || 0), 0),
            totalSpent: this.users.reduce((sum, u) => sum + (u.totalSpent || 0), 0),
            totalOrders: this.users.reduce((sum, u) => sum + (u.totalOrders || 0), 0)
        };
    }
    
    // التحقق إذا كان المستخدم نشطاً
    isUserActive(user) {
        if (!user.lastLogin) return false;
        
        const lastLoginTime = new Date(user.lastLogin);
        const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
        return lastLoginTime > twentyFourHoursAgo;
    }
    
    // التحقق إذا كان المستخدم جديداً اليوم
    isUserNewToday(user) {
        if (!user.createdAt) return false;
        
        const createdAt = new Date(user.createdAt);
        const today = new Date();
        return createdAt.toDateString() === today.toDateString();
    }
    
    // إعداد واجهة المستخدمين المتقدمة
    setupAdvancedUsersUI() {
        this.setupUserSearch();
        this.setupUserActions();
        this.setupBulkActions();
        this.setupUserExport();
    }
    
    // إعداد بحث المستخدمين المتقدم
    setupUserSearch() {
        const searchInput = document.getElementById('advancedUserSearch');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.performAdvancedSearch(e.target.value);
            });
        }
    }
    
    // البحث المتقدم
    performAdvancedSearch(query) {
        if (!query.trim()) {
            this.displayUsers(this.users);
            return;
        }
        
        const searchResults = this.users.filter(user => 
            this.userMatchesQuery(user, query.toLowerCase())
        );
        
        this.displayUsers(searchResults);
    }
    
    // مطابقة المستخدم مع الاستعلام
    userMatchesQuery(user, query) {
        const searchableFields = [
            user.name,
            user.email,
            user.userId,
            user.id,
            user.phone,
            user.gameId
        ].filter(Boolean).map(f => f.toLowerCase());
        
        return searchableFields.some(field => field.includes(query));
    }
    
    // عرض المستخدمين
    displayUsers(users) {
        // هنا يمكنك إضافة منطق العرض المتقدم
        console.log('Displaying users:', users.length);
    }
    
    // إعداد إجراءات المستخدم
    setupUserActions() {
        // إضافة مستمعي الأحداث للأزرار المختلفة
    }
    
    // إعداد الإجراءات الجماعية
    setupBulkActions() {
        const bulkActionBtn = document.getElementById('bulkActionsBtn');
        if (bulkActionBtn) {
            bulkActionBtn.addEventListener('click', () => this.showBulkActionsModal());
        }
    }
    
    // عرض نافذة الإجراءات الجماعية
    showBulkActionsModal() {
        const modal = document.createElement('div');
        modal.className = 'admin-modal';
        modal.id = 'bulkActionsModal';
        
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3><i class="fas fa-users-cog"></i> الإجراءات الجماعية</h3>
                    <button class="modal-close" onclick="this.closest('.admin-modal').remove()">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="bulk-actions-grid">
                        <div class="bulk-action-card" data-action="sendMessage">
                            <i class="fas fa-comment-alt"></i>
                            <h4>إرسال رسالة</h4>
                            <p>إرسال رسالة لمجموعة من المستخدمين</p>
                        </div>
                        
                        <div class="bulk-action-card" data-action="addBalance">
                            <i class="fas fa-plus-circle"></i>
                            <h4>إضافة رصيد</h4>
                            <p>إضافة رصيد لعدة مستخدمين</p>
                        </div>
                        
                        <div class="bulk-action-card" data-action="changeStatus">
                            <i class="fas fa-user-check"></i>
                            <h4>تغيير الحالة</h4>
                            <p>تفعيل أو تعليق حسابات</p>
                        </div>
                        
                        <div class="bulk-action-card" data-action="exportData">
                            <i class="fas fa-file-export"></i>
                            <h4>تصدير البيانات</h4>
                            <p>تصدير بيانات المستخدمين</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        modal.style.display = 'flex';
        setTimeout(() => modal.classList.add('active'), 10);
        
        // إضافة مستمعي الأحداث
        this.setupBulkActionListeners(modal);
    }
    
    // إعداد مستمعي الإجراءات الجماعية
    setupBulkActionListeners(modal) {
        modal.querySelectorAll('.bulk-action-card').forEach(card => {
            card.addEventListener('click', () => {
                const action = card.dataset.action;
                this.handleBulkAction(action, modal);
            });
        });
    }
    
    // التعامل مع الإجراء الجماعي
    handleBulkAction(action, modal) {
        modal.remove();
        
        switch(action) {
            case 'sendMessage':
                this.openBulkMessageModal();
                break;
            case 'addBalance':
                this.openBulkBalanceModal();
                break;
            case 'changeStatus':
                this.openBulkStatusModal();
                break;
            case 'exportData':
                this.exportUsersData();
                break;
        }
    }
    
    // نافذة الرسائل الجماعية
    openBulkMessageModal() {
        // تنفيذ إرسال الرسائل الجماعية
        showNotification('جاري فتح نافذة الرسائل الجماعية...', 'info');
    }
    
    // نافذة إضافة الرصيد الجماعي
    openBulkBalanceModal() {
        // تنفيذ إضافة الرصيد الجماعي
        showNotification('جاري فتح نافذة إضافة الرصيد الجماعي...', 'info');
    }
    
    // نافذة تغيير الحالة الجماعية
    openBulkStatusModal() {
        // تنفيذ تغيير الحالة الجماعية
        showNotification('جاري فتح نافذة تغيير الحالة الجماعية...', 'info');
    }
    
    // إعداد تصدير البيانات
    setupUserExport() {
        const exportBtn = document.getElementById('exportUsersData');
        if (exportBtn) {
            exportBtn.addEventListener('click', () => this.exportUsersData());
        }
    }
    
    // تصدير بيانات المستخدمين
    exportUsersData() {
        const data = this.prepareExportData();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `users_export_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        showNotification('تم تصدير بيانات المستخدمين بنجاح', 'success');
    }
    
    // تحضير بيانات التصدير
    prepareExportData() {
        return {
            exportDate: new Date().toISOString(),
            totalUsers: this.userStats.total,
            summary: this.userStats,
            users: this.users.map(user => ({
                id: user.id,
                name: user.name,
                email: user.email,
                userId: user.userId,
                balance: user.balance,
                totalOrders: user.totalOrders,
                totalSpent: user.totalSpent,
                level: user.level,
                lastLogin: user.lastLogin,
                createdAt: user.createdAt,
                status: user.status
            }))
        };
    }
    
    // إدارة رصيد المستخدم
    async manageUserBalance(userId, amount, action = 'add', reason = '') {
        try {
            const userRef = ref(database, `users/${userId}`);
            const userSnapshot = await get(userRef);
            
            if (!userSnapshot.exists()) {
                throw new Error('المستخدم غير موجود');
            }
            
            const userData = userSnapshot.val();
            const currentBalance = userData.balance || 0;
            let newBalance;
            
            switch(action) {
                case 'add':
                    newBalance = currentBalance + amount;
                    break;
                case 'subtract':
                    newBalance = currentBalance - amount;
                    if (newBalance < 0) newBalance = 0;
                    break;
                case 'set':
                    newBalance = amount;
                    break;
                default:
                    throw new Error('إجراء غير معروف');
            }
            
            // تحديث الرصيد
            await update(userRef, {
                balance: newBalance,
                balanceUpdated: Date.now()
            });
            
            // تسجيل العملية
            const transactionRef = ref(database, `balanceTransactions/${userId}`);
            const newTransactionRef = push(transactionRef);
            
            await set(newTransactionRef, {
                id: newTransactionRef.key,
                userId,
                adminId: currentAdmin.uid,
                previousBalance: currentBalance,
                newBalance,
                amount,
                action,
                reason,
                timestamp: Date.now()
            });
            
            return {
                success: true,
                previousBalance: currentBalance,
                newBalance
            };
            
        } catch (error) {
            console.error('❌ خطأ في إدارة الرصيد:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }
    
    // تعليق/تفعيل حساب المستخدم
    async toggleUserStatus(userId, suspend = true) {
        try {
            const userRef = ref(database, `users/${userId}`);
            const newStatus = suspend ? 'suspended' : 'active';
            
            await update(userRef, {
                status: newStatus,
                statusUpdated: Date.now()
            });
            
            // تسجيل العملية
            const statusLogRef = ref(database, `userStatusLogs/${userId}`);
            const newLogRef = push(statusLogRef);
            
            await set(newLogRef, {
                id: newLogRef.key,
                userId,
                adminId: currentAdmin.uid,
                previousStatus: suspend ? 'active' : 'suspended',
                newStatus,
                timestamp: Date.now(),
                reason: 'إداري'
            });
            
            showNotification(
                suspend ? 'تم تعليق الحساب بنجاح' : 'تم تفعيل الحساب بنجاح',
                'success'
            );
            
            return true;
            
        } catch (error) {
            console.error('❌ خطأ في تغيير حالة المستخدم:', error);
            showNotification('حدث خطأ في تغيير حالة المستخدم', 'error');
            return false;
        }
    }
    
    // الحصول على سجل معاملات المستخدم
    async getUserTransactions(userId) {
        try {
            const ordersRef = ref(database, 'orders');
            const paymentsRef = ref(database, 'paymentRequests');
            
            const [ordersSnapshot, paymentsSnapshot] = await Promise.all([
                get(ordersRef),
                get(paymentsRef)
            ]);
            
            const transactions = [];
            
            // جمع الطلبات
            if (ordersSnapshot.exists()) {
                const orders = ordersSnapshot.val();
                Object.entries(orders).forEach(([id, order]) => {
                    if (order.userId === userId) {
                        transactions.push({
                            id,
                            type: 'order',
                            amount: order.price,
                            description: order.productName,
                            status: order.status,
                            timestamp: order.timestamp,
                            details: order
                        });
                    }
                });
            }
            
            // جمع الشحنات
            if (paymentsSnapshot.exists()) {
                const payments = paymentsSnapshot.val();
                Object.entries(payments).forEach(([id, payment]) => {
                    if (payment.userId === userId) {
                        transactions.push({
                            id,
                            type: 'payment',
                            amount: payment.amount,
                            description: 'شحن رصيد',
                            status: payment.status,
                            timestamp: payment.timestamp,
                            details: payment
                        });
                    }
                });
            }
            
            // ترتيب حسب التاريخ
            transactions.sort((a, b) => b.timestamp - a.timestamp);
            
            return transactions;
            
        } catch (error) {
            console.error('❌ خطأ في جلب معاملات المستخدم:', error);
            return [];
        }
    }
}

// تهيئة النظام عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('usersPage')) {
        new AdminUsers();
    }
});

// تصدير دوال مساعدة
export async function getUserFullDetails(userId) {
    const users = new AdminUsers();
    const transactions = await users.getUserTransactions(userId);
    
    // جلب بيانات المستخدم الإضافية
    const userRef = ref(database, `users/${userId}`);
    const snapshot = await get(userRef);
    
    if (snapshot.exists()) {
        return {
            ...snapshot.val(),
            transactions,
            totalTransactions: transactions.length,
            totalSpentTransactions: transactions
                .filter(t => t.type === 'order' && t.status === 'completed')
                .reduce((sum, t) => sum + t.amount, 0)
        };
    }
    
    return null;
}

// تصدير الفئة
export default AdminUsers;