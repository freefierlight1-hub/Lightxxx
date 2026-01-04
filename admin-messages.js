import { database, ref, get, set, push } from './firebase-config.js';
import { showNotification } from './Lightadmin.js';

// إدارة نظام الرسائل المنبثقة
class AdminMessages {
    constructor() {
        this.initMessagesSystem();
    }
    
    async initMessagesSystem() {
        await this.loadMessagesStats();
        this.setupMessageForm();
        this.setupMessageListeners();
    }
    
    // تحميل إحصائيات الرسائل
    async loadMessagesStats() {
        try {
            const messagesRef = ref(database, 'adminMessages');
            const snapshot = await get(messagesRef);
            
            let totalMessages = 0;
            let unreadMessages = 0;
            
            if (snapshot.exists()) {
                const messages = snapshot.val();
                totalMessages = Object.keys(messages).length;
                
                // عد الرسائل غير المقروءة
                unreadMessages = Object.values(messages).filter(
                    msg => !msg.readBy || !msg.readBy.includes('admin')
                ).length;
            }
            
            // تحديث الشارات
            this.updateBadge('messagesBadge', unreadMessages);
            
        } catch (error) {
            console.error('❌ خطأ في تحميل إحصائيات الرسائل:', error);
        }
    }
    
    // إعداد نموذج إرسال الرسائل
    setupMessageForm() {
        const sendBtn = document.getElementById('sendMessageBtn');
        if (sendBtn) {
            sendBtn.addEventListener('click', () => this.openSendMessageModal());
        }
    }
    
    // إعداد مستمعي الأحداث للرسائل
    setupMessageListeners() {
        // تحديث تلقائي لإحصائيات الرسائل
        setInterval(() => this.loadMessagesStats(), 30000);
    }
    
    // فتح نافذة إرسال الرسائل
    openSendMessageModal(user = null) {
        const modal = document.createElement('div');
        modal.className = 'admin-modal';
        modal.id = 'sendMessageModal';
        
        const userInfo = user ? `
            <div class="message-recipient-info">
                <i class="fas fa-user"></i>
                <div>
                    <h4>${user.name || user.email || 'مستخدم'}</h4>
                    <p>${user.email || 'لا يوجد إيميل'}</p>
                </div>
            </div>
        ` : '';
        
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3><i class="fas fa-bullhorn"></i> إرسال رسالة منبثقة</h3>
                    <button class="modal-close" onclick="this.closest('.admin-modal').remove()">&times;</button>
                </div>
                <div class="modal-body">
                    ${userInfo}
                    
                    <form id="messageForm">
                        <div class="form-group">
                            <label for="messageType">
                                <i class="fas fa-tag"></i> نوع الرسالة
                            </label>
                            <select id="messageType" required>
                                <option value="info">معلومة</option>
                                <option value="warning">تحذير</option>
                                <option value="success">نجاح</option>
                                <option value="promotion">عرض ترويجي</option>
                                <option value="update">تحديث النظام</option>
                            </select>
                        </div>
                        
                        <div class="form-group">
                            <label for="messageRecipients">
                                <i class="fas fa-users"></i> المستلمون
                            </label>
                            <select id="messageRecipients" required>
                                <option value="all">جميع المستخدمين</option>
                                <option value="active">المستخدمين النشطين</option>
                                <option value="vip">المستخدمين VIP</option>
                                <option value="specific">مستخدم محدد</option>
                            </select>
                        </div>
                        
                        <div class="form-group" id="specificUserGroup" style="display: none;">
                            <label for="specificUserId">
                                <i class="fas fa-user"></i> معرف المستخدم
                            </label>
                            <input type="text" id="specificUserId" placeholder="أدخل معرف المستخدم">
                        </div>
                        
                        <div class="form-group">
                            <label for="messageTitle">
                                <i class="fas fa-heading"></i> عنوان الرسالة
                            </label>
                            <input type="text" id="messageTitle" placeholder="عنوان الرسالة" required>
                        </div>
                        
                        <div class="form-group">
                            <label for="messageContent">
                                <i class="fas fa-comment-alt"></i> محتوى الرسالة
                            </label>
                            <textarea id="messageContent" rows="5" placeholder="اكتب محتوى الرسالة هنا..." required></textarea>
                        </div>
                        
                        <div class="form-group">
                            <label for="messageLink">
                                <i class="fas fa-link"></i> رابط إضافي (اختياري)
                            </label>
                            <input type="url" id="messageLink" placeholder="https://...">
                        </div>
                        
                        <div class="form-group">
                            <label>
                                <i class="fas fa-clock"></i> خيارات التوقيت
                            </label>
                            <div class="checkbox-group">
                                <label>
                                    <input type="checkbox" id="sendNow" checked>
                                    <span>إرسال فوري</span>
                                </label>
                                <label>
                                    <input type="checkbox" id="scheduleMessage">
                                    <span>جدولة الرسالة</span>
                                </label>
                            </div>
                        </div>
                        
                        <div class="form-group" id="scheduleGroup" style="display: none;">
                            <label for="scheduleTime">
                                <i class="fas fa-calendar-alt"></i> وقت الجدولة
                            </label>
                            <input type="datetime-local" id="scheduleTime">
                        </div>
                        
                        <div class="form-actions">
                            <button type="button" class="btn-secondary" onclick="this.closest('.admin-modal').remove()">
                                إلغاء
                            </button>
                            <button type="submit" class="btn-primary">
                                <i class="fas fa-paper-plane"></i> إرسال الرسالة
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        modal.style.display = 'flex';
        setTimeout(() => modal.classList.add('active'), 10);
        
        // إعداد المستمعين للنموذج
        this.setupMessageFormListeners(modal, user);
    }
    
    // إعداد مستمعي نموذج الرسالة
    setupMessageFormListeners(modal, user) {
        const form = modal.querySelector('#messageForm');
        const recipientsSelect = modal.querySelector('#messageRecipients');
        const specificUserGroup = modal.querySelector('#specificUserGroup');
        const sendNowCheckbox = modal.querySelector('#sendNow');
        const scheduleCheckbox = modal.querySelector('#scheduleMessage');
        const scheduleGroup = modal.querySelector('#scheduleGroup');
        
        // إذا كان هناك مستخدم محدد
        if (user) {
            recipientsSelect.value = 'specific';
            specificUserGroup.style.display = 'block';
            modal.querySelector('#specificUserId').value = user.id;
        }
        
        // التحكم في عرض حقل المستخدم المحدد
        recipientsSelect.addEventListener('change', function() {
            specificUserGroup.style.display = this.value === 'specific' ? 'block' : 'none';
        });
        
        // التحكم في عرض خيارات الجدولة
        scheduleCheckbox.addEventListener('change', function() {
            scheduleGroup.style.display = this.checked ? 'block' : 'none';
            sendNowCheckbox.checked = !this.checked;
        });
        
        sendNowCheckbox.addEventListener('change', function() {
            if (this.checked) {
                scheduleCheckbox.checked = false;
                scheduleGroup.style.display = 'none';
            }
        });
        
        // إرسال النموذج
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.sendMessage(form, modal);
        });
    }
    
    // إرسال الرسالة
    async sendMessage(form, modal) {
        try {
            const messageData = {
                type: form.querySelector('#messageType').value,
                recipients: form.querySelector('#messageRecipients').value,
                title: form.querySelector('#messageTitle').value,
                content: form.querySelector('#messageContent').value,
                link: form.querySelector('#messageLink').value || null,
                sender: 'admin',
                createdAt: Date.now(),
                status: 'sent'
            };
            
            // إذا كان هناك مستخدم محدد
            if (messageData.recipients === 'specific') {
                const userId = form.querySelector('#specificUserId').value;
                if (userId) {
                    messageData.specificUserId = userId;
                }
            }
            
            // إذا كانت مجدولة
            if (form.querySelector('#scheduleMessage').checked) {
                const scheduleTime = form.querySelector('#scheduleTime').value;
                if (scheduleTime) {
                    messageData.scheduledFor = new Date(scheduleTime).getTime();
                    messageData.status = 'scheduled';
                }
            }
            
            // حفظ الرسالة في قاعدة البيانات
            const messagesRef = ref(database, 'adminMessages');
            const newMessageRef = push(messagesRef);
            await set(newMessageRef, {
                ...messageData,
                id: newMessageRef.key
            });
            
            // إذا كانت رسالة فورية، إرسال إشعارات
            if (messageData.status === 'sent') {
                await this.sendMessageNotifications(messageData);
            }
            
            showNotification('تم إرسال الرسالة بنجاح', 'success');
            modal.remove();
            
            // تحديث الإحصائيات
            await this.loadMessagesStats();
            
        } catch (error) {
            console.error('❌ خطأ في إرسال الرسالة:', error);
            showNotification('حدث خطأ في إرسال الرسالة', 'error');
        }
    }
    
    // إرسال إشعارات الرسالة للمستخدمين
    async sendMessageNotifications(messageData) {
        try {
            const notificationsRef = ref(database, 'userNotifications');
            
            if (messageData.recipients === 'all') {
                // إرسال لجميع المستخدمين
                const usersRef = ref(database, 'users');
                const usersSnapshot = await get(usersRef);
                
                if (usersSnapshot.exists()) {
                    const users = usersSnapshot.val();
                    Object.keys(users).forEach(async (userId) => {
                        const userNotificationRef = push(ref(database, `userNotifications/${userId}`));
                        await set(userNotificationRef, {
                            messageId: messageData.id,
                            type: messageData.type,
                            title: messageData.title,
                            content: messageData.content,
                            link: messageData.link,
                            read: false,
                            createdAt: Date.now()
                        });
                    });
                }
            } else if (messageData.recipients === 'specific' && messageData.specificUserId) {
                // إرسال لمستخدم محدد
                const userNotificationRef = push(ref(database, `userNotifications/${messageData.specificUserId}`));
                await set(userNotificationRef, {
                    messageId: messageData.id,
                    type: messageData.type,
                    title: messageData.title,
                    content: messageData.content,
                    link: messageData.link,
                    read: false,
                    createdAt: Date.now()
                });
            }
            
        } catch (error) {
            console.error('❌ خطأ في إرسال الإشعارات:', error);
        }
    }
    
    // تحديث الشارات
    updateBadge(badgeId, count) {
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
}

// تهيئة النظام عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('messagesPage')) {
        new AdminMessages();
    }
});

// إرسال رسالة لمستخدم محدد
export async function sendMessageToUser(user) {
    const messages = new AdminMessages();
    messages.openSendMessageModal(user);
}

// تصدير الفئة
export default AdminMessages;