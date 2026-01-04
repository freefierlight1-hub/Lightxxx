import { database, ref, get, set, update, remove } from './firebase-config.js';
import { showNotification } from './Lightadmin.js';

// إدارة نظام المنتجات
class AdminProducts {
    constructor() {
        this.products = [];
        this.categories = [];
        this.initProductsSystem();
    }
    
    async initProductsSystem() {
        await this.loadProducts();
        await this.loadCategories();
        this.setupProductsUI();
    }
    
    // تحميل المنتجات
    async loadProducts() {
        try {
            const productsRef = ref(database, 'products');
            const snapshot = await get(productsRef);
            
            if (snapshot.exists()) {
                this.products = Object.entries(snapshot.val()).map(([id, data]) => ({
                    id,
                    ...data
                }));
            } else {
                this.products = [];
            }
            
            this.renderProductsTable();
            
        } catch (error) {
            console.error('❌ خطأ في تحميل المنتجات:', error);
            showNotification('حدث خطأ في تحميل المنتجات', 'error');
        }
    }
    
    // تحميل الأقسام
    async loadCategories() {
        try {
            const categoriesRef = ref(database, 'categories');
            const snapshot = await get(categoriesRef);
            
            if (snapshot.exists()) {
                this.categories = snapshot.val();
            } else {
                // أقسام افتراضية
                this.categories = [
                    { id: 'featured', name: 'مميز', icon: 'fa-star' },
                    { id: 'popular', name: 'الأكثر مبيعاً', icon: 'fa-fire' },
                    { id: 'new', name: 'جديد', icon: 'fa-certificate' },
                    { id: 'discount', name: 'تخفيضات', icon: 'fa-percentage' }
                ];
                
                // حفظ الأقسام الافتراضية
                await set(ref(database, 'categories'), this.categories);
            }
            
        } catch (error) {
            console.error('❌ خطأ في تحميل الأقسام:', error);
        }
    }
    
    // إعداد واجهة المنتجات
    setupProductsUI() {
        this.setupAddProductButton();
        this.setupProductFilters();
        this.setupProductSearch();
    }
    
    // إعداد زر إضافة منتج
    setupAddProductButton() {
        const addBtn = document.getElementById('addProductBtn');
        if (addBtn) {
            addBtn.addEventListener('click', () => this.openAddProductModal());
        }
    }
    
    // إعداد فلترة المنتجات
    setupProductFilters() {
        // يمكنك إضافة فلترة حسب اللعبة، السعر، القسم، إلخ
    }
    
    // إعداد بحث المنتجات
    setupProductSearch() {
        const searchInput = document.getElementById('searchProducts');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                const searchTerm = e.target.value.toLowerCase();
                this.filterProducts(searchTerm);
            });
        }
    }
    
    // فلترة المنتجات
    filterProducts(searchTerm) {
        const filtered = this.products.filter(product => 
            product.name.toLowerCase().includes(searchTerm) ||
            product.game.toLowerCase().includes(searchTerm) ||
            product.description?.toLowerCase().includes(searchTerm) ||
            product.category?.toLowerCase().includes(searchTerm)
        );
        
        this.renderProductsTable(filtered);
    }
    
    // عرض جدول المنتجات
    renderProductsTable(products = this.products) {
        const container = document.getElementById('productsTableBody');
        if (!container) return;
        
        container.innerHTML = '';
        
        if (products.length === 0) {
            container.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center">
                        <div class="empty-state">
                            <i class="fas fa-box-open fa-2x"></i>
                            <p>لا توجد منتجات</p>
                        </div>
                    </td>
                </tr>
            `;
            return;
        }
        
        products.forEach((product, index) => {
            const row = document.createElement('tr');
            
            row.innerHTML = `
                <td>${index + 1}</td>
                <td>
                    <div class="product-cell">
                        <div class="product-image">
                            <i class="fas ${this.getGameIcon(product.game)}"></i>
                        </div>
                        <div class="product-info">
                            <div class="product-name">${product.name}</div>
                            <div class="product-game">${product.game}</div>
                            <div class="product-category">
                                <span class="badge">${product.category || 'عام'}</span>
                            </div>
                        </div>
                    </div>
                </td>
                <td>${product.description || 'لا يوجد وصف'}</td>
                <td class="text-center">
                    <span class="price-badge">$${product.price}</span>
                </td>
                <td class="text-center">
                    <span class="status-badge ${product.isActive ? 'active' : 'inactive'}">
                        ${product.isActive ? 'نشط' : 'غير نشط'}
                    </span>
                </td>
                <td class="text-center">
                    <span class="stock-badge ${product.stock > 0 ? 'in-stock' : 'out-of-stock'}">
                        ${product.stock || 'غير محدود'}
                    </span>
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-action edit-product" data-product-id="${product.id}">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-action delete-product" data-product-id="${product.id}">
                            <i class="fas fa-trash"></i>
                        </button>
                        <button class="btn-action view-stats" data-product-id="${product.id}">
                            <i class="fas fa-chart-bar"></i>
                        </button>
                    </div>
                </td>
            `;
            
            container.appendChild(row);
        });
        
        // إضافة مستمعي الأحداث للأزرار
        this.setupProductActions();
    }
    
    // الحصول على أيقونة اللعبة
    getGameIcon(gameName) {
        const gameIcons = {
            'فري فاير': 'fa-fire',
            'ببجي': 'fa-crosshairs',
            'فالورانت': 'fa-shield-alt',
            'COD': 'fa-gamepad',
            'Fortnite': 'fa-building',
            'Roblox': 'fa-cube'
        };
        
        for (const [game, icon] of Object.entries(gameIcons)) {
            if (gameName.includes(game)) {
                return icon;
            }
        }
        
        return 'fa-gamepad';
    }
    
    // إعداد إجراءات المنتجات
    setupProductActions() {
        document.querySelectorAll('.edit-product').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const productId = e.currentTarget.dataset.productId;
                const product = this.products.find(p => p.id === productId);
                if (product) this.editProduct(product);
            });
        });
        
        document.querySelectorAll('.delete-product').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const productId = e.currentTarget.dataset.productId;
                this.deleteProduct(productId);
            });
        });
    }
    
    // فتح نافذة إضافة منتج
    openAddProductModal(product = null) {
        const isEdit = !!product;
        const modal = document.createElement('div');
        modal.className = 'admin-modal';
        modal.id = 'productModal';
        
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3><i class="fas ${isEdit ? 'fa-edit' : 'fa-plus'}"></i> ${isEdit ? 'تعديل المنتج' : 'إضافة منتج جديد'}</h3>
                    <button class="modal-close" onclick="this.closest('.admin-modal').remove()">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="productForm">
                        <div class="form-row">
                            <div class="form-group">
                                <label for="productName">
                                    <i class="fas fa-heading"></i> اسم المنتج
                                </label>
                                <input type="text" id="productName" value="${product?.name || ''}" required>
                            </div>
                            
                            <div class="form-group">
                                <label for="productGame">
                                    <i class="fas fa-gamepad"></i> اللعبة
                                </label>
                                <select id="productGame" required>
                                    <option value="">اختر اللعبة</option>
                                    <option value="فري فاير" ${product?.game === 'فري فاير' ? 'selected' : ''}>فري فاير</option>
                                    <option value="ببجي موبايل" ${product?.game === 'ببجي موبايل' ? 'selected' : ''}>ببجي موبايل</option>
                                    <option value="فالورانت" ${product?.game === 'فالورانت' ? 'selected' : ''}>فالورانت</option>
                                    <option value="COD Mobile" ${product?.game === 'COD Mobile' ? 'selected' : ''}>COD Mobile</option>
                                    <option value="Fortnite" ${product?.game === 'Fortnite' ? 'selected' : ''}>Fortnite</option>
                                    <option value="Roblox" ${product?.game === 'Roblox' ? 'selected' : ''}>Roblox</option>
                                    <option value="أخرى" ${product?.game === 'أخرى' ? 'selected' : ''}>أخرى</option>
                                </select>
                            </div>
                        </div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label for="productPrice">
                                    <i class="fas fa-dollar-sign"></i> السعر ($)
                                </label>
                                <input type="number" id="productPrice" value="${product?.price || ''}" step="0.01" min="0" required>
                            </div>
                            
                            <div class="form-group">
                                <label for="productStock">
                                    <i class="fas fa-box"></i> المخزون
                                </label>
                                <input type="number" id="productStock" value="${product?.stock || ''}" min="0" placeholder="اتركه فارغاً لغير محدود">
                            </div>
                        </div>
                        
                        <div class="form-group">
                            <label for="productDescription">
                                <i class="fas fa-align-left"></i> الوصف
                            </label>
                            <textarea id="productDescription" rows="3">${product?.description || ''}</textarea>
                        </div>
                        
                        <div class="form-group">
                            <label for="productCategory">
                                <i class="fas fa-tags"></i> القسم
                            </label>
                            <div class="categories-grid" id="categoriesGrid">
                                <!-- سيتم ملؤها بالأقسام -->
                            </div>
                        </div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label for="productDiscount">
                                    <i class="fas fa-percentage"></i> نسبة الخصم (%)
                                </label>
                                <input type="number" id="productDiscount" value="${product?.discount || 0}" min="0" max="100">
                            </div>
                            
                            <div class="form-group">
                                <label for="productSortOrder">
                                    <i class="fas fa-sort-numeric-down"></i> ترتيب العرض
                                </label>
                                <input type="number" id="productSortOrder" value="${product?.sortOrder || 0}">
                            </div>
                        </div>
                        
                        <div class="form-group">
                            <label>
                                <i class="fas fa-toggle-on"></i> إعدادات المنتج
                            </label>
                            <div class="checkbox-group">
                                <label>
                                    <input type="checkbox" id="productIsActive" ${product?.isActive !== false ? 'checked' : ''}>
                                    <span>المنتج نشط</span>
                                </label>
                                <label>
                                    <input type="checkbox" id="productIsFeatured" ${product?.isFeatured ? 'checked' : ''}>
                                    <span>مميز</span>
                                </label>
                                <label>
                                    <input type="checkbox" id="productIsPopular" ${product?.isPopular ? 'checked' : ''}>
                                    <span>أكثر مبيعاً</span>
                                </label>
                            </div>
                        </div>
                        
                        <div class="form-actions">
                            <button type="button" class="btn-secondary" onclick="this.closest('.admin-modal').remove()">
                                إلغاء
                            </button>
                            <button type="submit" class="btn-primary">
                                <i class="fas fa-save"></i> ${isEdit ? 'حفظ التعديلات' : 'إضافة المنتج'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        modal.style.display = 'flex';
        setTimeout(() => modal.classList.add('active'), 10);
        
        // تعبئة الأقسام
        this.populateCategories(modal, product);
        
        // إعداد مستمع النموذج
        this.setupProductFormListener(modal, product);
    }
    
    // تعبئة الأقسام
    populateCategories(modal, product) {
        const container = modal.querySelector('#categoriesGrid');
        container.innerHTML = '';
        
        this.categories.forEach(category => {
            const isSelected = product?.categories?.includes(category.id) || product?.category === category.id;
            
            const categoryEl = document.createElement('div');
            categoryEl.className = `category-item ${isSelected ? 'selected' : ''}`;
            categoryEl.dataset.categoryId = category.id;
            
            categoryEl.innerHTML = `
                <i class="fas ${category.icon}"></i>
                <span>${category.name}</span>
            `;
            
            categoryEl.addEventListener('click', () => {
                categoryEl.classList.toggle('selected');
            });
            
            container.appendChild(categoryEl);
        });
    }
    
    // إعداد مستمع نموذج المنتج
    setupProductFormListener(modal, product) {
        const form = modal.querySelector('#productForm');
        
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.saveProduct(form, modal, product);
        });
    }
    
    // حفظ المنتج
    async saveProduct(form, modal, existingProduct) {
        try {
            const productData = {
                name: form.querySelector('#productName').value,
                game: form.querySelector('#productGame').value,
                price: parseFloat(form.querySelector('#productPrice').value),
                description: form.querySelector('#productDescription').value || null,
                stock: form.querySelector('#productStock').value ? parseInt(form.querySelector('#productStock').value) : null,
                discount: parseInt(form.querySelector('#productDiscount').value) || 0,
                sortOrder: parseInt(form.querySelector('#productSortOrder').value) || 0,
                isActive: form.querySelector('#productIsActive').checked,
                isFeatured: form.querySelector('#productIsFeatured').checked,
                isPopular: form.querySelector('#productIsPopular').checked,
                updatedAt: Date.now()
            };
            
            // جمع الأقسام المختارة
            const selectedCategories = Array.from(modal.querySelectorAll('.category-item.selected'))
                .map(el => el.dataset.categoryId);
            
            if (selectedCategories.length > 0) {
                productData.categories = selectedCategories;
                productData.category = selectedCategories[0]; // القسم الرئيسي
            }
            
            let productRef;
            
            if (existingProduct) {
                // تحديث منتج موجود
                productRef = ref(database, `products/${existingProduct.id}`);
                await update(productRef, productData);
                showNotification('تم تحديث المنتج بنجاح', 'success');
            } else {
                // إضافة منتج جديد
                productRef = ref(database, 'products');
                const newProductRef = push(productRef);
                productData.createdAt = Date.now();
                await set(newProductRef, productData);
                showNotification('تم إضافة المنتج بنجاح', 'success');
            }
            
            modal.remove();
            await this.loadProducts(); // إعادة تحميل المنتجات
            
        } catch (error) {
            console.error('❌ خطأ في حفظ المنتج:', error);
            showNotification('حدث خطأ في حفظ المنتج', 'error');
        }
    }
    
    // تعديل منتج
    editProduct(product) {
        this.openAddProductModal(product);
    }
    
    // حذف منتج
    async deleteProduct(productId) {
        if (!confirm('هل أنت متأكد من حذف هذا المنتج؟')) return;
        
        try {
            const productRef = ref(database, `products/${productId}`);
            await remove(productRef);
            
            showNotification('تم حذف المنتج بنجاح', 'success');
            await this.loadProducts();
            
        } catch (error) {
            console.error('❌ خطأ في حذف المنتج:', error);
            showNotification('حدث خطأ في حذف المنتج', 'error');
        }
    }
}

// تهيئة النظام عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('productsPage')) {
        new AdminProducts();
    }
});

// تصدير الفئة
export default AdminProducts;