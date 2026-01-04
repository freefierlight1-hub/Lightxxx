import { 
    auth, 
    database, 
    onAuthStateChanged,
    ref, 
    get, 
    set,
    update,
    remove,
    signOut,
    onValue
} from './firebase-config.js';

// متغيرات عامة
let currentAdmin = null;
let adminData = null;
let usersData = [];
let ordersData = [];
let paymentsData = [];
let productsData = [];
let filteredUsers = [];
let currentPage = 1;
let usersPerPage = 10;
let usersChart = null;
let revenueChart = null;

// عناصر DOM
const adminLoading = document.getElementById('adminLoading');
const adminName = document.getElementById('adminName');
const adminLogoutBtn = document.getElementById('adminLogout');
const toggleMenuBtn = document.getElementById('toggleMenu');
const adminSidebar = document.getElementById('adminSidebar');
const adminNavItems = document.querySelectorAll('.admin-nav-item');
const adminPages = document.querySelectorAll('.admin-page');

// تهيئة الصفحة
document.addEventListener('DOMContentLoaded', initAdminPanel);

async function initAdminPanel() {
    await checkAdminAuth();
    hideLoadingScreen();
    setupEventListeners();
    await loadDashboardData();
    await loadUsersData();
    setupCharts();
    startAutoRefresh();
}

// التحقق من صلاحية المشرف
async function checkAdminAuth() {
    return new Promise((resolve, reject) => {
        onAuthStateChanged(auth, async (user) => {
            if (user) {
                currentAdmin = user;
                
                // التحقق إذا كان المستخدم مشرفاً
                const adminRef = ref(database, 'admins/' + user.uid);
                const snapshot = await get(adminRef);
                
                if (snapshot.exists()) {
                    adminData = snapshot.val();
                    updateAdminUI();
                    resolve();
                } else {
                    // إذا لم يكن مشرفاً، توجيه للصفحة الرئيسية
                    window.location.href = 'index.html';
                }
            } else {
                // إذا لم يكن مسجلاً دخولاً
                window.location.href = 'auth.html?type=login';
            }
        });
    });
}

// تحديث واجهة المشرف
function updateAdminUI() {
    if (adminData && currentAdmin) {
        adminName.textContent = adminData.name || currentAdmin.email.split('@')[0];
    }
}

// إخفاء شاشة التحميل
function hideLoadingScreen() {
    if (adminLoading) {
        setTimeout(() => {
            adminLoading.style.opacity = '0';
            setTimeout(() => {
                adminLoading.style.display = 'none';
            }, 500);
        }, 500);
    }
}

// إعداد مستمعي الأحداث
function setupEventListeners() {
    // تسجيل الخروج
    if (adminLogoutBtn) {
        adminLogoutBtn.addEventListener('click', handleAdminLogout);
    }
    
    // تبديل القائمة
    if (toggleMenuBtn) {
        toggleMenuBtn.addEventListener('click', () => {
            adminSidebar.classList.toggle('active');
        });
    }
    
    // التنقل بين الصفحات
    adminNavItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const page = item.dataset.page;
            
            // تحديث القائمة النشطة
            adminNavItems.forEach(navItem => navItem.classList.remove('active'));
            item.classList.add('active');
            
            // إظهار الصفحة المطلوبة
            adminPages.forEach(pageEl => pageEl.classList.remove('active'));
            document.getElementById(`${page}Page`).classList.add('active');
            
            // تحميل بيانات الصفحة إذا لزم
            switch(page) {
                case 'dashboard':
                    loadDashboardData();
                    break;
                case 'users':
                    loadUsersData();
                    break;
                case 'products':
                    loadProductsData();
                    break;
                case 'orders':
                    loadOrdersData();
                    break;
                case 'messages':
                    loadMessagesData();
                    break;
            }
        });
    });
    
    // تحديث اللوحة الرئيسية
    const refreshBtn = document.getElementById('refreshDashboard');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', () => {
            loadDashboardData();
            showNotification('تم تحديث البيانات', 'success');
        });
    }
    
    // تصدير تقرير
    const exportBtn = document.getElementById('exportDashboard');
    if (exportBtn) {
        exportBtn.addEventListener('click', exportDashboardReport);
    }
}

// تحميل بيانات اللوحة الرئيسية
async function loadDashboardData() {
    try {
        // تحديث وقت التحديث الأخير
        updateLastUpdateTime();
        
        // تحميل إحصائيات المستخدمين
        await loadUsersStats();
        
        // تحميل إحصائيات الطلبات
        await loadOrdersStats();
        
        // تحميل إحصائيات الإيرادات
        await loadRevenueStats();
        
        // تحميل الطلبات الحديثة
        await loadRecentOrders();
        
        // تحميل نشاط المستخدمين
        await loadUserActivity();
        
    } catch (error) {
        console.error('❌ خطأ في تحميل بيانات اللوحة:', error);
        showNotification('حدث خطأ في تحميل البيانات', 'error');
    }
}

// تحميل إحصائيات المستخدمين
async function loadUsersStats() {
    try {
        const usersRef = ref(database, 'users');
        const snapshot = await get(usersRef);
        
        if (snapshot.exists()) {
            const users = snapshot.val();
            const totalUsers = Object.keys(users).length;
            
            // المستخدمين النشطين (آخر دخول خلال 24 ساعة)
            const activeUsers = Object.values(users).filter(user => {
                if (user.lastLogin) {
                    const lastLoginTime = new Date(user.lastLogin);
                    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
                    return lastLoginTime > twentyFourHoursAgo;
                }
                return false;
            }).length;
            
            // تحديث الواجهة
            document.getElementById('totalUsersCount').textContent = totalUsers;
            document.getElementById('statTotalUsers').textContent = totalUsers.toLocaleString();
            document.getElementById('statActiveUsers').textContent = activeUsers;
            
            // حساب النسبة المئوية للتغيير (مثال)
            const prevDayUsers = Math.floor(totalUsers * 0.95); // بيانات وهمية
            const changePercentage = ((totalUsers - prevDayUsers) / prevDayUsers * 100).toFixed(1);
            
            const changeElement = document.getElementById('usersChange');
            changeElement.textContent = `${changePercentage}%`;
            changeElement.className = changePercentage >= 0 ? 'stat-change positive' : 'stat-change negative';
            
            updateBadge('usersBadge', totalUsers);
        }
    } catch (error) {
        console.error('❌ خطأ في تحميل إحصائيات المستخدمين:', error);
    }
}

// تحميل إحصائيات الطلبات
async function loadOrdersStats() {
    try {
        const ordersRef = ref(database, 'orders');
        const snapshot = await get(ordersRef);
        
        if (snapshot.exists()) {
            const orders = snapshot.val();
            const totalOrders = Object.keys(orders).length;
            
            // الطلبات اليوم
            const today = new Date().toDateString();
            const todayOrders = Object.values(orders).filter(order => {
                const orderDate = new Date(order.timestamp).toDateString();
                return orderDate === today;
            }).length;
            
            // تحديث الواجهة
            document.getElementById('statTodayOrders').textContent = todayOrders;
            updateBadge('ordersBadge', totalOrders);
        }
    } catch (error) {
        console.error('❌ خطأ في تحميل إحصائيات الطلبات:', error);
    }
}

// تحميل إحصائيات الإيرادات
async function loadRevenueStats() {
    try {
        const ordersRef = ref(database, 'orders');
        const paymentsRef = ref(database, 'paymentRequests');
        const ordersSnapshot = await get(ordersRef);
        const paymentsSnapshot = await get(paymentsRef);
        
        let totalRevenue = 0;
        let todayRevenue = 0;
        const today = new Date().toDateString();
        
        // إيرادات الطلبات
        if (ordersSnapshot.exists()) {
            const orders = ordersSnapshot.val();
            Object.values(orders).forEach(order => {
                if (order.status === 'completed' && order.price) {
                    totalRevenue += order.price;
                    
                    const orderDate = new Date(order.timestamp).toDateString();
                    if (orderDate === today) {
                        todayRevenue += order.price;
                    }
                }
            });
        }
        
        // إيرادات الشحنات
        if (paymentsSnapshot.exists()) {
            const payments = paymentsSnapshot.val();
            Object.values(payments).forEach(payment => {
                if (payment.status === 'completed' && payment.amount) {
                    totalRevenue += payment.amount;
                    
                    const paymentDate = new Date(payment.timestamp).toDateString();
                    if (paymentDate === today) {
                        todayRevenue += payment.amount;
                    }
                }
            });
        }
        
        // تحديث الواجهة
        document.getElementById('totalRevenue').textContent = `$${totalRevenue.toFixed(2)}`;
        document.getElementById('statTotalRevenue').textContent = `$${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    } catch (error) {
        console.error('❌ خطأ في تحميل إحصائيات الإيرادات:', error);
    }
}

// تحميل الطلبات الحديثة
async function loadRecentOrders() {
    try {
        const ordersRef = ref(database, 'orders');
        const snapshot = await get(ordersRef);
        
        if (snapshot.exists()) {
            const orders = snapshot.val();
            const recentOrders = Object.entries(orders)
                .sort(([,a], [,b]) => b.timestamp - a.timestamp)
                .slice(0, 5);
            
            const container = document.getElementById('recentOrdersTable');
            container.innerHTML = '';
            
            recentOrders.forEach(([id, order]) => {
                const template = document.getElementById('recentOrderTemplate').content.cloneNode(true);
                
                // ملء البيانات
                template.querySelector('.order-id').textContent = `#${id.slice(-6)}`;
                template.querySelector('.order-user').textContent = order.userName || 'مستخدم';
                template.querySelector('.order-product').textContent = order.productName || 'منتج';
                template.querySelector('.order-price').textContent = `$${order.price || 0}`;
                
                const statusElement = template.querySelector('.order-status');
                statusElement.textContent = getOrderStatusText(order.status);
                statusElement.classList.add(getOrderStatusClass(order.status));
                
                const timeAgo = getTimeAgo(order.timestamp);
                template.querySelector('.order-time').textContent = timeAgo;
                
                container.appendChild(template);
            });
        }
    } catch (error) {
        console.error('❌ خطأ في تحميل الطلبات الحديثة:', error);
    }
}

// تحميل نشاط المستخدمين
async function loadUserActivity() {
    try {
        const usersRef = ref(database, 'users');
        const snapshot = await get(usersRef);
        
        if (snapshot.exists()) {
            const users = snapshot.val();
            const userActivities = [];
            
            // جمع نشاط المستخدمين
            Object.entries(users).forEach(([id, user]) => {
                if (user.lastLogin) {
                    userActivities.push({
                        id,
                        name: user.name || user.email?.split('@')[0] || 'مستخدم',
                        lastActivity: user.lastLogin,
                        type: 'login'
                    });
                }
            });
            
            // فرز حسب النشاط الأحدث
            userActivities.sort((a, b) => b.lastActivity - a.lastActivity);
            
            const container = document.getElementById('userActivityList');
            container.innerHTML = '';
            
            userActivities.slice(0, 5).forEach(activity => {
                const template = document.getElementById('userActivityTemplate').content.cloneNode(true);
                
                template.querySelector('.user-name').textContent = activity.name;
                template.querySelector('.activity-text').textContent = 'قام بتسجيل الدخول';
                template.querySelector('.activity-time').textContent = getTimeAgo(activity.lastActivity);
                
                container.appendChild(template);
            });
        }
    } catch (error) {
        console.error('❌ خطأ في تحميل نشاط المستخدمين:', error);
    }
}

// تحميل بيانات المستخدمين
async function loadUsersData() {
    try {
        const usersRef = ref(database, 'users');
        const snapshot = await get(usersRef);
        
        if (snapshot.exists()) {
            usersData = Object.entries(snapshot.val()).map(([id, data]) => ({
                id,
                ...data
            }));
            
            filteredUsers = [...usersData];
            renderUsersTable();
            setupUsersFilters();
        } else {
            showNotification('لا يوجد مستخدمين بعد', 'info');
        }
    } catch (error) {
        console.error('❌ خطأ في تحميل بيانات المستخدمين:', error);
        showNotification('حدث خطأ في تحميل بيانات المستخدمين', 'error');
    }
}

// عرض جدول المستخدمين
function renderUsersTable() {
    const start = (currentPage - 1) * usersPerPage;
    const end = start + usersPerPage;
    const currentUsers = filteredUsers.slice(start, end);
    
    const tbody = document.getElementById('usersTableBody');
    tbody.innerHTML = '';
    
    if (currentUsers.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center">
                    <div class="empty-state">
                        <i class="fas fa-users-slash fa-2x"></i>
                        <p>لا يوجد مستخدمين</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    currentUsers.forEach((user, index) => {
        const template = document.getElementById('userRowTemplate').content.cloneNode(true);
        const row = template.querySelector('tr');
        
        // الفهرس
        row.querySelector('td:nth-child(1)').textContent = start + index + 1;
        
        // معلومات المستخدم
        const userCell = row.querySelector('.user-cell');
        userCell.querySelector('.user-name').textContent = user.name || user.email?.split('@')[0] || 'مستخدم';
        userCell.querySelector('.user-email').textContent = user.email || 'لا يوجد إيميل';
        userCell.querySelector('.user-id').textContent = `ID: ${user.userId || user.id.slice(-8)}`;
        
        // معلومات الحساب
        const joinDate = user.createdAt ? new Date(user.createdAt).toLocaleDateString('ar-SA') : 'غير محدد';
        const lastLogin = user.lastLogin ? getTimeAgo(user.lastLogin) : 'لم يسجل دخول';
        
        row.querySelector('.account-info').innerHTML = `
            <div class="info-item">
                <i class="fas fa-calendar"></i>
                <span>التسجيل: ${joinDate}</span>
            </div>
            <div class="info-item">
                <i class="fas fa-sign-in-alt"></i>
                <span>آخر دخول: ${lastLogin}</span>
            </div>
            <div class="info-item">
                <i class="fas fa-star"></i>
                <span>المستوى: ${user.level || 0}</span>
            </div>
        `;
        
        // المعلومات المالية
        row.querySelector('.balance-amount').textContent = `$${user.balance || 0}`;
        row.querySelector('.financial-stats').innerHTML = `
            <span class="stat"><i class="fas fa-shopping-bag"></i> ${user.totalOrders || 0} طلب</span>
            <span class="stat"><i class="fas fa-dollar-sign"></i> $${user.totalSpent || 0}</span>
        `;
        
        // حالة النشاط
        let activityClass = 'inactive';
        let activityText = 'غير نشط';
        
        if (user.lastLogin) {
            const lastLoginTime = new Date(user.lastLogin);
            const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
            const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
            
            if (lastLoginTime > oneHourAgo) {
                activityClass = 'active';
                activityText = 'نشط الآن';
            } else if (lastLoginTime > twentyFourHoursAgo) {
                activityClass = 'idle';
                activityText = 'نشط مؤخراً';
            }
        }
        
        row.querySelector('.activity-status').className = `activity-status ${activityClass}`;
        row.querySelector('.activity-status').innerHTML = `<i class="fas fa-circle"></i> ${activityText}`;
        row.querySelector('.activity-time').textContent = `آخر نشاط: ${user.lastLogin ? getTimeAgo(user.lastLogin) : 'غير معروف'}`;
        
        // حالة الحساب
        const statusClass = user.status === 'suspended' ? 'suspended' : 'active';
        const statusText = user.status === 'suspended' ? 'موقوف' : 'نشط';
        
        row.querySelector('.status-badge').className = `status-badge ${statusClass}`;
        row.querySelector('.status-badge').textContent = statusText;
        
        // إعداد أزرار الإجراءات
        const actionBtns = row.querySelectorAll('.btn-action');
        actionBtns.forEach(btn => {
            btn.dataset.userId = user.id;
            btn.addEventListener('click', (e) => {
                const action = e.currentTarget.classList[1];
                const userId = e.currentTarget.dataset.userId;
                handleUserAction(action, userId);
            });
        });
        
        tbody.appendChild(row);
    });
    
    // تحديث معلومات الجدول
    updateTableInfo();
    
    // إنشاء الترقيم
    createPagination();
}

// إعداد فلترة المستخدمين
function setupUsersFilters() {
    const searchInput = document.getElementById('searchUsers');
    const filterType = document.getElementById('filterUserType');
    const sortSelect = document.getElementById('sortUsers');
    const applyFiltersBtn = document.getElementById('applyUserFilters');
    
    if (searchInput) {
        searchInput.addEventListener('input', applyUsersFilters);
    }
    
    if (filterType) {
        filterType.addEventListener('change', applyUsersFilters);
    }
    
    if (sortSelect) {
        sortSelect.addEventListener('change', applyUsersFilters);
    }
    
    if (applyFiltersBtn) {
        applyFiltersBtn.addEventListener('click', applyUsersFilters);
    }
}

// تطبيق الفلترة والترتيب
function applyUsersFilters() {
    let filtered = [...usersData];
    
    // البحث
    const searchTerm = document.getElementById('searchUsers').value.toLowerCase();
    if (searchTerm) {
        filtered = filtered.filter(user => 
            (user.name && user.name.toLowerCase().includes(searchTerm)) ||
            (user.email && user.email.toLowerCase().includes(searchTerm)) ||
            (user.userId && user.userId.toLowerCase().includes(searchTerm)) ||
            (user.id && user.id.toLowerCase().includes(searchTerm))
        );
    }
    
    // التصفية حسب النوع
    const filterType = document.getElementById('filterUserType').value;
    switch(filterType) {
        case 'active':
            filtered = filtered.filter(user => {
                if (user.lastLogin) {
                    const lastLoginTime = new Date(user.lastLogin);
                    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
                    return lastLoginTime > twentyFourHoursAgo;
                }
                return false;
            });
            break;
        case 'inactive':
            filtered = filtered.filter(user => {
                if (user.lastLogin) {
                    const lastLoginTime = new Date(user.lastLogin);
                    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
                    return lastLoginTime < thirtyDaysAgo;
                }
                return true;
            });
            break;
        case 'vip':
            filtered = filtered.filter(user => (user.level || 0) >= 3);
            break;
        case 'new':
            filtered = filtered.filter(user => {
                if (user.createdAt) {
                    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
                    return user.createdAt > sevenDaysAgo.getTime();
                }
                return false;
            });
            break;
    }
    
    // التصفية حسب التاريخ
    const dateFrom = document.getElementById('userDateFrom').value;
    const dateTo = document.getElementById('userDateTo').value;
    
    if (dateFrom) {
        const fromDate = new Date(dateFrom);
        filtered = filtered.filter(user => {
            if (user.createdAt) {
                return user.createdAt >= fromDate.getTime();
            }
            return false;
        });
    }
    
    if (dateTo) {
        const toDate = new Date(dateTo);
        toDate.setHours(23, 59, 59, 999);
        filtered = filtered.filter(user => {
            if (user.createdAt) {
                return user.createdAt <= toDate.getTime();
            }
            return false;
        });
    }
    
    // الترتيب
    const sortBy = document.getElementById('sortUsers').value;
    switch(sortBy) {
        case 'newest':
            filtered.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
            break;
        case 'oldest':
            filtered.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
            break;
        case 'balance':
            filtered.sort((a, b) => (b.balance || 0) - (a.balance || 0));
            break;
        case 'orders':
            filtered.sort((a, b) => (b.totalOrders || 0) - (a.totalOrders || 0));
            break;
    }
    
    filteredUsers = filtered;
    currentPage = 1;
    renderUsersTable();
}

// تحديث معلومات الجدول
function updateTableInfo() {
    const start = (currentPage - 1) * usersPerPage + 1;
    const end = Math.min(currentPage * usersPerPage, filteredUsers.length);
    const total = filteredUsers.length;
    
    const infoElement = document.getElementById('usersTableInfo');
    if (infoElement) {
        infoElement.textContent = `عرض ${start} إلى ${end} من ${total} مستخدم`;
    }
}

// إنشاء الترقيم
function createPagination() {
    const totalPages = Math.ceil(filteredUsers.length / usersPerPage);
    const paginationElement = document.getElementById('usersPagination');
    
    if (!paginationElement) return;
    
    paginationElement.innerHTML = '';
    
    // زر السابق
    const prevBtn = document.createElement('button');
    prevBtn.innerHTML = '<i class="fas fa-chevron-right"></i>';
    prevBtn.disabled = currentPage === 1;
    prevBtn.addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage--;
            renderUsersTable();
        }
    });
    paginationElement.appendChild(prevBtn);
    
    // أرقام الصفحات
    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage + 1 < maxVisiblePages) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }
    
    for (let i = startPage; i <= endPage; i++) {
        const pageBtn = document.createElement('button');
        pageBtn.textContent = i;
        pageBtn.className = i === currentPage ? 'active' : '';
        pageBtn.addEventListener('click', () => {
            currentPage = i;
            renderUsersTable();
        });
        paginationElement.appendChild(pageBtn);
    }
    
    // زر التالي
    const nextBtn = document.createElement('button');
    nextBtn.innerHTML = '<i class="fas fa-chevron-left"></i>';
    nextBtn.disabled = currentPage === totalPages;
    nextBtn.addEventListener('click', () => {
        if (currentPage < totalPages) {
            currentPage++;
            renderUsersTable();
        }
    });
    paginationElement.appendChild(nextBtn);
}

// التعامل مع إجراءات المستخدم
function handleUserAction(action, userId) {
    const user = usersData.find(u => u.id === userId);
    if (!user) return;
    
    switch(action) {
        case 'view-user':
            viewUserDetails(user);
            break;
        case 'edit-user':
            editUser(user);
            break;
        case 'message-user':
            sendMessageToUser(user);
            break;
        case 'manage-balance':
            manageUserBalance(user);
            break;
    }
}

// عرض تفاصيل المستخدم
function viewUserDetails(user) {
    const modal = createModal('userDetailsModal', `
        <div class="user-details-modal">
            <div class="user-header">
                <div class="user-avatar-large">
                    <i class="fas fa-user-circle"></i>
                </div>
                <div class="user-header-info">
                    <h3>${user.name || 'مستخدم'}</h3>
                    <p>${user.email || 'لا يوجد إيميل'}</p>
                    <div class="user-tags">
                        <span class="tag">ID: ${user.userId || user.id.slice(-8)}</span>
                        <span class="tag ${user.level >= 3 ? 'vip' : ''}">المستوى ${user.level || 0}</span>
                    </div>
                </div>
            </div>
            
            <div class="user-stats-grid">
                <div class="stat-card">
                    <i class="fas fa-wallet"></i>
                    <div>
                        <span class="label">الرصيد</span>
                        <span class="value">$${user.balance || 0}</span>
                    </div>
                </div>
                <div class="stat-card">
                    <i class="fas fa-shopping-bag"></i>
                    <div>
                        <span class="label">الطلبات</span>
                        <span class="value">${user.totalOrders || 0}</span>
                    </div>
                </div>
                <div class="stat-card">
                    <i class="fas fa-dollar-sign"></i>
                    <div>
                        <span class="label">المصاريف</span>
                        <span class="value">$${user.totalSpent || 0}</span>
                    </div>
                </div>
                <div class="stat-card">
                    <i class="fas fa-calendar"></i>
                    <div>
                        <span class="label">منذ التسجيل</span>
                        <span class="value">${getTimeAgo(user.createdAt)}</span>
                    </div>
                </div>
            </div>
            
            <div class="user-info-sections">
                <div class="info-section">
                    <h4><i class="fas fa-info-circle"></i> معلومات الحساب</h4>
                    <div class="info-grid">
                        <div class="info-item">
                            <span class="label">حالة الحساب:</span>
                            <span class="value ${user.status === 'suspended' ? 'text-danger' : 'text-success'}">
                                ${user.status === 'suspended' ? 'موقوف' : 'نشط'}
                            </span>
                        </div>
                        <div class="info-item">
                            <span class="label">تاريخ التسجيل:</span>
                            <span class="value">${user.createdAt ? new Date(user.createdAt).toLocaleString('ar-SA') : 'غير محدد'}</span>
                        </div>
                        <div class="info-item">
                            <span class="label">آخر دخول:</span>
                            <span class="value">${user.lastLogin ? getTimeAgo(user.lastLogin) : 'لم يسجل دخول'}</span>
                        </div>
                        <div class="info-item">
                            <span class="label">تقدم المستوى:</span>
                            <span class="value">${user.levelProgress || 0}%</span>
                        </div>
                    </div>
                </div>
                
                <div class="info-section">
                    <h4><i class="fas fa-chart-line"></i> الإحصائيات</h4>
                    <div class="info-grid">
                        <div class="info-item">
                            <span class="label">متوسط قيمة الطلب:</span>
                            <span class="value">$${user.totalOrders ? (user.totalSpent / user.totalOrders).toFixed(2) : 0}</span>
                        </div>
                        <div class="info-item">
                            <span class="label">آخر طلب:</span>
                            <span class="value">${user.lastOrder ? getTimeAgo(user.lastOrder) : 'لا يوجد'}</span>
                        </div>
                        <div class="info-item">
                            <span class="label">عدد الشحنات:</span>
                            <span class="value">${user.paymentCount || 0}</span>
                        </div>
                        <div class="info-item">
                            <span class="label">قيمة الشحنات:</span>
                            <span class="value">$${user.paymentTotal || 0}</span>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="modal-actions">
                <button class="btn-secondary" onclick="closeModal('userDetailsModal')">إغلاق</button>
                <button class="btn-primary" onclick="editUserFromModal('${user.id}')">تعديل البيانات</button>
                <button class="btn-warning" onclick="suspendUser('${user.id}', ${user.status === 'suspended'})">
                    ${user.status === 'suspended' ? 'تفعيل الحساب' : 'تعليق الحساب'}
                </button>
            </div>
        </div>
    `);
    
    document.body.appendChild(modal);
    showModal('userDetailsModal');
}

// إعداد الرسوم البيانية
function setupCharts() {
    // رسم بياني للإيرادات
    const revenueCtx = document.getElementById('revenueChart');
    if (revenueCtx) {
        revenueChart = new Chart(revenueCtx.getContext('2d'), {
            type: 'line',
            data: {
                labels: generateLast30DaysLabels(),
                datasets: [{
                    label: 'الإيرادات اليومية',
                    data: generateSampleRevenueData(),
                    borderColor: '#3498db',
                    backgroundColor: 'rgba(52, 152, 219, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'top',
                        rtl: true
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return '$' + value;
                            }
                        }
                    }
                }
            }
        });
    }
    
    // رسم بياني للطلبات
    const ordersCtx = document.getElementById('ordersChart');
    if (ordersCtx) {
        usersChart = new Chart(ordersCtx.getContext('2d'), {
            type: 'doughnut',
            data: {
                labels: ['مكتملة', 'قيد الانتظار', 'ملغاة'],
                datasets: [{
                    data: [65, 25, 10],
                    backgroundColor: [
                        '#27ae60',
                        '#f39c12',
                        '#e74c3c'
                    ]
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'bottom',
                        rtl: true
                    }
                }
            }
        });
    }
}

// دوال مساعدة
function updateLastUpdateTime() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('ar-SA', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    
    const element = document.getElementById('lastUpdate');
    if (element) {
        element.textContent = `آخر تحديث: ${timeString}`;
    }
}

function updateBadge(badgeId, count) {
    const badge = document.getElementById(badgeId);
    if (badge) {
        if (count > 0) {
            badge.textContent = count > 99 ? '99+' : count;
            badge.style.display = 'flex';
        } else {
            badge.style.display = 'none';
        }
    }
}

function getOrderStatusClass(status) {
    switch(status) {
        case 'completed': return 'completed';
        case 'pending': return 'pending';
        case 'cancelled': return 'cancelled';
        case 'failed': return 'cancelled';
        default: return 'pending';
    }
}

function getOrderStatusText(status) {
    switch(status) {
        case 'completed': return 'مكتمل';
        case 'pending': return 'قيد الانتظار';
        case 'cancelled': return 'ملغى';
        case 'failed': return 'فشل';
        default: return 'قيد الانتظار';
    }
}

function getTimeAgo(timestamp) {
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
    
    return new Date(timestamp).toLocaleDateString('ar-SA');
}

function generateLast30DaysLabels() {
    const labels = [];
    for (let i = 29; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        labels.push(date.toLocaleDateString('ar-SA', { month: 'short', day: 'numeric' }));
    }
    return labels;
}

function generateSampleRevenueData() {
    const data = [];
    for (let i = 0; i < 30; i++) {
        data.push(Math.floor(Math.random() * 1000) + 100);
    }
    return data;
}

function createModal(id, content) {
    const modal = document.createElement('div');
    modal.className = 'admin-modal';
    modal.id = id;
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <button class="modal-close" onclick="closeModal('${id}')">&times;</button>
            </div>
            <div class="modal-body">
                ${content}
            </div>
        </div>
    `;
    return modal;
}

function showModal(id) {
    const modal = document.getElementById(id);
    if (modal) {
        modal.style.display = 'flex';
        setTimeout(() => modal.classList.add('active'), 10);
    }
}

function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) {
        modal.classList.remove('active');
        setTimeout(() => {
            modal.style.display = 'none';
            modal.remove();
        }, 300);
    }
}

// إظهار الإشعارات
function showNotification(message, type = 'info') {
    const notificationsContainer = document.getElementById('adminNotifications');
    if (!notificationsContainer) return;
    
    const notification = document.createElement('div');
    notification.className = `notification-item ${type}`;
    
    const icons = {
        success: 'fa-check-circle',
        error: 'fa-times-circle',
        warning: 'fa-exclamation-triangle',
        info: 'fa-info-circle'
    };
    
    notification.innerHTML = `
        <div class="notification-content">
            <div class="notification-icon">
                <i class="fas ${icons[type] || icons.info}"></i>
            </div>
            <div class="notification-text">
                <p>${message}</p>
            </div>
            <button class="notification-close" onclick="this.parentElement.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    
    notificationsContainer.appendChild(notification);
    
    // إزالة الإشعار تلقائياً بعد 5 ثوانٍ
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 5000);
}

// بدء التحديث التلقائي
function startAutoRefresh() {
    // تحديث بيانات اللوحة كل دقيقة
    setInterval(() => {
        if (document.querySelector('#dashboardPage').classList.contains('active')) {
            loadDashboardData();
        }
    }, 60000);
    
    // تحديث وقت التحديث الأخير كل 10 ثوانٍ
    setInterval(updateLastUpdateTime, 10000);
}

// تصدير تقرير اللوحة
function exportDashboardReport() {
    // هنا يمكنك إضافة منطق تصدير البيانات
    showNotification('جاري تحضير التقرير للتحميل...', 'info');
    
    setTimeout(() => {
        showNotification('تم تحضير التقرير بنجاح', 'success');
        // يمكنك إضافة منطق التحميل الفعلي هنا
    }, 2000);
}

// تسجيل خروج المشرف
async function handleAdminLogout() {
    if (confirm('هل أنت متأكد من تسجيل الخروج؟')) {
        try {
            await signOut(auth);
            showNotification('تم تسجيل الخروج بنجاح', 'success');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1000);
        } catch (error) {
            console.error('❌ خطأ في تسجيل الخروج:', error);
            showNotification('حدث خطأ أثناء تسجيل الخروج', 'error');
        }
    }
}

// تصدير الدوال للاستخدام في النوافذ المنبثقة
window.closeModal = closeModal;
window.showModal = showModal;

// ====== تصدير الدوال ======
export {
    showNotification,
    loadDashboardData,
    loadUsersData,
    getTimeAgo
};