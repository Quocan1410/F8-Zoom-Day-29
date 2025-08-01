// Utility function to escape HTML and prevent XSS attacks
function escapeHTML(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
}

// API Configuration
const API_BASE_URL = "https://dummyjson.com";

// Global variables
let allProducts = [];
let filteredProducts = [];
let currentPage = 1;
let productsPerPage = 12;
let categories = [];
let currentImageIndex = 0;
let productImages = [];

// Create fallback products data
function createFallbackProducts() {
    return [
        {
            id: 1,
            title: "iPhone 15 Pro Max",
            description: "Điện thoại thông minh cao cấp với chip A17 Pro mạnh mẽ và camera chất lượng cao",
            price: 1199.99,
            discountPercentage: 5,
            rating: 4.8,
            stock: 25,
            brand: "Apple",
            category: "smartphones",
            thumbnail: "https://i.dummyjson.com/data/products/1/thumbnail.jpg",
            images: [
                "https://i.dummyjson.com/data/products/1/1.jpg",
                "https://i.dummyjson.com/data/products/1/2.jpg",
                "https://i.dummyjson.com/data/products/1/3.jpg",
            ],
            sku: "IPHONE15PM",
            weight: 221,
            dimensions: { width: 7.81, height: 16.0, depth: 0.32 },
            warrantyInformation: "1 năm bảo hành",
            returnPolicy: "30 ngày đổi trả",
            tags: ["smartphone", "apple", "premium"],
        },
        {
            id: 2,
            title: "MacBook Air M2",
            description: "Laptop siêu mỏng với chip M2 hiệu năng cao, pin lâu và màn hình Retina sắc nét",
            price: 999.99,
            discountPercentage: 10,
            rating: 4.9,
            stock: 15,
            brand: "Apple",
            category: "laptops",
            thumbnail: "https://i.dummyjson.com/data/products/6/thumbnail.png",
            images: [
                "https://i.dummyjson.com/data/products/6/1.png",
                "https://i.dummyjson.com/data/products/6/2.jpg",
                "https://i.dummyjson.com/data/products/6/3.png",
            ],
            sku: "MBA13M2",
            weight: 1240,
            dimensions: { width: 30.41, height: 21.24, depth: 1.13 },
            warrantyInformation: "1 năm bảo hành",
            returnPolicy: "14 ngày đổi trả",
            tags: ["laptop", "apple", "ultrabook"],
        },
    ];
}

// Initialize the application
document.addEventListener("DOMContentLoaded", function () {
    const currentPage = window.location.pathname;

    if (currentPage.includes("detail.html")) {
        initializeProductDetail();
    } else {
        initializeProductList();
    }
});

// Initialize product list page
async function initializeProductList() {
    try {
        showLoading(true);

        // Load products first
        await loadProducts();

        // Ensure we have products before proceeding
        if (!allProducts || allProducts.length === 0) {
            allProducts = createFallbackProducts();
            filteredProducts = [...allProducts];
        }

        // Then load categories
        await loadCategories();

        // Setup UI
        setupEventListeners();
        setupFilters();
        renderProducts();

        showLoading(false);
    } catch (error) {
        showLoading(false);

        // Force load fallback data if everything fails
        allProducts = createFallbackProducts();
        filteredProducts = [...allProducts];

        // Extract categories from fallback data
        const uniqueCategories = [...new Set(allProducts.map((product) => product.category))];
        categories = uniqueCategories;

        // Setup UI with fallback data
        setupEventListeners();
        setupFilters();
        renderProducts();
    }
}

// Initialize product detail page
async function initializeProductDetail() {
    try {
        showLoading(true);
        const productId = getProductIdFromURL();

        if (!productId) {
            showErrorMessage();
            return;
        }
        // Try to load product detail directly from API first
        let product = await loadProductDetail(productId);

        // If failed, load all products and search locally
        if (!product) {
            await loadProducts();
            // Use === for strict comparison and convert to number
            product = allProducts.find((p) => p.id === parseInt(productId));
        }

        if (product) {
            renderProductDetail(product);
            setupDetailEventListeners();
        } else {
            showErrorMessage();
        }
        showLoading(false);
    } catch (error) {
        showLoading(false);
        showErrorMessage();
    }
}

// Load all products from API
async function loadProducts() {
    try {
        // Get all products (limit=0 means all)
        const response = await fetch(`${API_BASE_URL}/products?limit=0`);

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        // Verify images exist and fix any missing ones
        allProducts = data.products.map((product) => ({
            ...product,
            thumbnail: product.thumbnail || `https://i.dummyjson.com/data/products/${product.id}/thumbnail.jpg`,
            images: product.images && product.images.length > 0 ? product.images : [`https://i.dummyjson.com/data/products/${product.id}/1.jpg`],
        }));

        filteredProducts = [...allProducts];
        return allProducts;
    } catch (error) {
        // Fallback with dummy data if API fails
        allProducts = createFallbackProducts();
        filteredProducts = [...allProducts];

        return allProducts;
    }
}

// Load categories from API
async function loadCategories() {
    try {
        const response = await fetch(`${API_BASE_URL}/products/category-list`);

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        categories = await response.json();
        return categories;
    } catch (error) {
        // Extract categories from loaded products as fallback
        const uniqueCategories = [...new Set(allProducts.map((product) => product.category))];
        categories = uniqueCategories;
        return categories;
    }
}

// Load product detail from API
async function loadProductDetail(productId) {
    try {
        const response = await fetch(`${API_BASE_URL}/products/${productId}`);

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const product = await response.json();

        // Ensure images are properly set
        if (!product.images || product.images.length === 0) {
            product.images = [product.thumbnail || `https://i.dummyjson.com/data/products/${product.id}/1.jpg`];
        }

        return product;
    } catch (error) {
        return null;
    }
}

// Get product ID from URL parameters
function getProductIdFromURL() {
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get("id");
    return id;
}

// Show/hide loading indicator
function showLoading(show) {
    const loading = document.getElementById("loading");
    if (loading) {
        loading.style.display = show ? "block" : "none";
    }
}

// Show error message
function showError(message) {
    showLoading(false);
    const productsGrid = document.getElementById("productsGrid");
    if (productsGrid) {
        productsGrid.innerHTML = `
            <div class="error-message" style="grid-column: 1 / -1;">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>Đã xảy ra lỗi</h3>
                <p>${escapeHTML(message)}</p>
                <button onclick="location.reload()" class="btn-primary" style="margin-top: 1rem;">
                    <i class="fas fa-refresh"></i> Thử lại
                </button>
            </div>
        `;
    }

    // Clear pagination on error
    const pagination = document.getElementById("pagination");
    if (pagination) pagination.innerHTML = "";
}

// Show error message for product detail
function showErrorMessage() {
    showLoading(false);
    const productDetail = document.getElementById("productDetail");
    const errorMessage = document.getElementById("errorMessage");

    if (productDetail) productDetail.style.display = "none";
    if (errorMessage) errorMessage.style.display = "block";
}

// Setup event listeners for product list
function setupEventListeners() {
    const searchInput = document.getElementById("searchInput");
    const categoryFilter = document.getElementById("categoryFilter");
    const sortFilter = document.getElementById("sortFilter");

    if (searchInput) {
        searchInput.addEventListener("input", debounce(handleSearch, 300));
    }

    if (categoryFilter) {
        categoryFilter.addEventListener("change", handleCategoryFilter);
    }

    if (sortFilter) {
        sortFilter.addEventListener("change", handleSort);
    }
}

// Setup event listeners for product detail
function setupDetailEventListeners() {
    const prevButton = document.getElementById("prevImage");
    const nextButton = document.getElementById("nextImage");
    const decreaseQty = document.getElementById("decreaseQty");
    const increaseQty = document.getElementById("increaseQty");
    const quantityInput = document.getElementById("quantity");
    const addToCartBtn = document.getElementById("addToCart");
    const buyNowBtn = document.getElementById("buyNow");

    if (prevButton) {
        prevButton.addEventListener("click", () => changeImage(-1));
    }

    if (nextButton) {
        nextButton.addEventListener("click", () => changeImage(1));
    }

    if (decreaseQty) {
        decreaseQty.addEventListener("click", () => changeQuantity(-1));
    }

    if (increaseQty) {
        increaseQty.addEventListener("click", () => changeQuantity(1));
    }

    if (quantityInput) {
        quantityInput.addEventListener("change", validateQuantity);
    }

    if (addToCartBtn) {
        addToCartBtn.addEventListener("click", addToCart);
    }

    if (buyNowBtn) {
        buyNowBtn.addEventListener("click", buyNow);
    }
}

// Debounce function for search
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Handle search functionality
function handleSearch() {
    const searchInput = document.getElementById("searchInput");
    const searchTerm = searchInput.value.toLowerCase().trim();

    if (searchTerm === "") {
        filteredProducts = [...allProducts];
    } else {
        filteredProducts = allProducts.filter(
            (product) =>
                product.title.toLowerCase().includes(searchTerm) ||
                product.description.toLowerCase().includes(searchTerm) ||
                product.category.toLowerCase().includes(searchTerm) ||
                (product.brand && product.brand.toLowerCase().includes(searchTerm))
        );
    }

    currentPage = 1;
    renderProducts();
}

// Handle category filter
function handleCategoryFilter() {
    const categoryFilter = document.getElementById("categoryFilter");
    const selectedCategory = categoryFilter.value;

    if (selectedCategory === "") {
        filteredProducts = [...allProducts];
    } else {
        filteredProducts = allProducts.filter((product) => product.category === selectedCategory);
    }

    // Apply search if there's a search term
    const searchInput = document.getElementById("searchInput");
    if (searchInput && searchInput.value.trim() !== "") {
        handleSearch();
        return;
    }

    currentPage = 1;
    renderProducts();
}

// Handle sorting
function handleSort() {
    const sortFilter = document.getElementById("sortFilter");
    const sortOption = sortFilter.value;

    switch (sortOption) {
        case "price-asc":
            filteredProducts.sort((a, b) => a.price - b.price);
            break;
        case "price-desc":
            filteredProducts.sort((a, b) => b.price - a.price);
            break;
        case "rating-desc":
            filteredProducts.sort((a, b) => b.rating - a.rating);
            break;
        case "name-asc":
            filteredProducts.sort((a, b) => a.title.localeCompare(b.title));
            break;
        default:
            // Default order (no sorting)
            break;
    }

    renderProducts();
}

// Setup filter options
function setupFilters() {
    const categoryFilter = document.getElementById("categoryFilter");

    if (categoryFilter && categories.length > 0) {
        // Clear existing options except the first one
        categoryFilter.innerHTML = '<option value="">Tất cả danh mục</option>';

        categories.forEach((category) => {
            const option = document.createElement("option");
            option.value = category;
            option.textContent = category.charAt(0).toUpperCase() + category.slice(1).replace("-", " ");
            categoryFilter.appendChild(option);
        });
    }
}

// Render products grid
function renderProducts() {
    const productsGrid = document.getElementById("productsGrid");
    if (!productsGrid) return;

    // Clear existing content
    productsGrid.innerHTML = "";

    // Check if we have any products at all
    if (!filteredProducts || filteredProducts.length === 0) {
        productsGrid.innerHTML = `
            <div class="error-message" style="grid-column: 1 / -1;">
                <i class="fas fa-search"></i>
                <h3>Không tìm thấy sản phẩm nào</h3>
                <p>Vui lòng thử tìm kiếm với từ khóa khác hoặc thay đổi bộ lọc.</p>
            </div>
        `;
        // Clear pagination when no products
        const pagination = document.getElementById("pagination");
        if (pagination) pagination.innerHTML = "";
        return;
    }

    const startIndex = (currentPage - 1) * productsPerPage;
    const endIndex = startIndex + productsPerPage;
    const productsToShow = filteredProducts.slice(startIndex, endIndex);

    // Generate product cards
    productsGrid.innerHTML = productsToShow.map((product) => createProductCard(product)).join("");

    // Render pagination
    renderPagination();

    // Add click event listeners to product cards
    const productCards = productsGrid.querySelectorAll(".product-card");
    productCards.forEach((card, index) => {
        card.addEventListener("click", () => {
            const productId = productsToShow[index].id;
            window.location.href = `detail.html?id=${productId}`;
        });
    });
}

// Create product card HTML
function createProductCard(product) {
    const discountPercentage = product.discountPercentage ? Math.round(product.discountPercentage) : 0;
    const originalPrice = discountPercentage > 0 ? product.price / (1 - discountPercentage / 100) : 0;

    return `
        <div class="product-card" data-id="${product.id}">
            <div class="product-image">
                <img src="${escapeHTML(product.thumbnail)}" alt="${escapeHTML(
        product.title
    )}" onerror="this.src='https://via.placeholder.com/300x200?text=No+Image'">
                ${discountPercentage > 0 ? `<div class="discount-badge">-${discountPercentage}%</div>` : ""}
            </div>
            <div class="product-content">
                <div class="product-category">${escapeHTML(product.category.replace("-", " "))}</div>
                <h3 class="product-title">${escapeHTML(product.title)}</h3>
                <div class="product-rating">
                    <div class="stars">${generateStars(product.rating)}</div>
                    <span class="rating-text">(${product.rating})</span>
                </div>
                <div class="product-price">
                    <span class="current-price">$${product.price.toFixed(2)}</span>
                    ${originalPrice > 0 ? `<span class="original-price">$${originalPrice.toFixed(2)}</span>` : ""}
                </div>
                <p class="product-description">${escapeHTML(product.description)}</p>
            </div>
        </div>
    `;
}

// Generate star rating HTML
function generateStars(rating) {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

    let starsHTML = "";

    // Full stars
    for (let i = 0; i < fullStars; i++) {
        starsHTML += '<i class="fas fa-star"></i>';
    }

    // Half star
    if (hasHalfStar) {
        starsHTML += '<i class="fas fa-star-half-alt"></i>';
    }

    // Empty stars
    for (let i = 0; i < emptyStars; i++) {
        starsHTML += '<i class="far fa-star"></i>';
    }

    return starsHTML;
}

// Render pagination
function renderPagination() {
    const pagination = document.getElementById("pagination");
    if (!pagination) return;

    // Don't show pagination if no products or less than one page
    if (!filteredProducts || filteredProducts.length === 0) {
        pagination.innerHTML = "";
        return;
    }

    const totalPages = Math.ceil(filteredProducts.length / productsPerPage);

    if (totalPages <= 1) {
        pagination.innerHTML = "";
        return;
    }

    let paginationHTML = "";

    // Previous button
    paginationHTML += `
        <button ${currentPage === 1 ? "disabled" : ""} onclick="changePage(${currentPage - 1})">
            <i class="fas fa-chevron-left"></i>
        </button>
    `;

    // Page numbers
    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, currentPage + 2);

    if (startPage > 1) {
        paginationHTML += `<button onclick="changePage(1)">1</button>`;
        if (startPage > 2) {
            paginationHTML += `<span>...</span>`;
        }
    }

    for (let i = startPage; i <= endPage; i++) {
        paginationHTML += `
            <button class="${i === currentPage ? "active" : ""}" onclick="changePage(${i})">
                ${i}
            </button>
        `;
    }

    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            paginationHTML += `<span>...</span>`;
        }
        paginationHTML += `<button onclick="changePage(${totalPages})">${totalPages}</button>`;
    }

    // Next button
    paginationHTML += `
        <button ${currentPage === totalPages ? "disabled" : ""} onclick="changePage(${currentPage + 1})">
            <i class="fas fa-chevron-right"></i>
        </button>
    `;

    pagination.innerHTML = paginationHTML;
}

// Change page
function changePage(page) {
    currentPage = page;
    renderProducts();
    window.scrollTo({ top: 0, behavior: "smooth" });
}

// Render product detail
function renderProductDetail(product) {
    // Set product images, ensure we always have at least one image
    productImages =
        product.images && product.images.length > 0
            ? product.images
            : [product.thumbnail || `https://i.dummyjson.com/data/products/${product.id}/1.jpg`];

    currentImageIndex = 0;

    // Update breadcrumb
    updateBreadcrumb(product);

    // Update product images
    updateProductImages();

    // Update product information
    updateProductInfo(product);

    // Show product detail section
    const productDetail = document.getElementById("productDetail");
    if (productDetail) {
        productDetail.style.display = "grid";
    }
}

// Update breadcrumb
function updateBreadcrumb(product) {
    const breadcrumbCategory = document.getElementById("breadcrumbCategory");
    const breadcrumbProduct = document.getElementById("breadcrumbProduct");

    if (breadcrumbCategory) {
        breadcrumbCategory.textContent = product.category.charAt(0).toUpperCase() + product.category.slice(1).replace("-", " ");
    }

    if (breadcrumbProduct) {
        breadcrumbProduct.textContent = product.title;
    }
}

// Update product images
function updateProductImages() {
    const mainImage = document.getElementById("mainImage");
    const imageThumbnails = document.getElementById("imageThumbnails");

    if (mainImage && productImages.length > 0) {
        const currentImageSrc = productImages[currentImageIndex];
        mainImage.src = currentImageSrc;
        mainImage.alt = "Product Image";
        mainImage.onerror = function () {
            this.src = "https://via.placeholder.com/400x400?text=No+Image";
        };
    }

    if (imageThumbnails) {
        imageThumbnails.innerHTML = productImages
            .map(
                (image, index) => `
            <div class="thumbnail ${index === currentImageIndex ? "active" : ""}" onclick="selectImage(${index})">
                <img src="${escapeHTML(image)}" alt="Thumbnail ${index + 1}" onerror="this.src='https://via.placeholder.com/80x80?text=No+Image'">
            </div>
        `
            )
            .join("");
    }
}

// Update product information
function updateProductInfo(product) {
    // Basic information
    const elements = {
        productTitle: product.title,
        productCategory: product.category.charAt(0).toUpperCase() + product.category.slice(1).replace("-", " "),
        productBrand: product.brand || "N/A",
        productDescription: product.description,
    };

    Object.entries(elements).forEach(([id, value]) => {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = value;
        }
    });

    // Rating
    const productStars = document.getElementById("productStars");
    const productRating = document.getElementById("productRating");
    const reviewCount = document.getElementById("reviewCount");

    if (productStars) {
        productStars.innerHTML = generateStars(product.rating);
    }

    if (productRating) {
        productRating.textContent = `${product.rating}/5`;
    }

    if (reviewCount) {
        reviewCount.textContent = `(${product.reviews?.length || 0} đánh giá)`;
    }

    // Price
    const discountPercentage = product.discountPercentage ? Math.round(product.discountPercentage) : 0;

    const currentPrice = document.getElementById("currentPrice");
    const originalPriceElement = document.getElementById("originalPrice");
    const discountBadge = document.getElementById("discountBadge");

    if (currentPrice) {
        currentPrice.textContent = `$${product.price.toFixed(2)}`;
    }

    if (originalPriceElement && discountPercentage > 0) {
        const originalPrice = product.price / (1 - discountPercentage / 100);
        originalPriceElement.textContent = `$${originalPrice.toFixed(2)}`;
        originalPriceElement.style.display = "block";
    } else if (originalPriceElement) {
        originalPriceElement.style.display = "none";
    }

    if (discountBadge) {
        if (discountPercentage > 0) {
            discountBadge.textContent = `-${discountPercentage}%`;
            discountBadge.style.display = "block";
        } else {
            discountBadge.style.display = "none";
        }
    }

    // Product details
    const detailElements = {
        productSku: product.sku || "N/A",
        productStock: product.stock > 0 ? `Còn ${product.stock} sản phẩm` : "Hết hàng",
        productWeight: product.weight ? `${product.weight}g` : "N/A",
        productDimensions: product.dimensions ? `${product.dimensions.width} x ${product.dimensions.height} x ${product.dimensions.depth} cm` : "N/A",
        productWarranty: product.warrantyInformation || "N/A",
        productReturn: product.returnPolicy || "N/A",
    };

    Object.entries(detailElements).forEach(([id, value]) => {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = value;
        }
    });

    // Tags
    const productTags = document.getElementById("productTags");
    if (productTags && product.tags && product.tags.length > 0) {
        productTags.innerHTML = product.tags.map((tag) => `<span class="tag">${escapeHTML(tag)}</span>`).join("");
    }

    // Update page title
    document.title = `${product.title} - F8 Store`;
}

// Select image
function selectImage(index) {
    currentImageIndex = index;
    updateProductImages();
}

// Change image (previous/next)
function changeImage(direction) {
    currentImageIndex += direction;

    if (currentImageIndex < 0) {
        currentImageIndex = productImages.length - 1;
    } else if (currentImageIndex >= productImages.length) {
        currentImageIndex = 0;
    }

    updateProductImages();
}

// Change quantity
function changeQuantity(change) {
    const quantityInput = document.getElementById("quantity");
    if (quantityInput) {
        let newQuantity = parseInt(quantityInput.value) + change;
        newQuantity = Math.max(1, newQuantity);
        quantityInput.value = newQuantity;
    }
}

// Validate quantity input
function validateQuantity() {
    const quantityInput = document.getElementById("quantity");
    if (quantityInput) {
        let quantity = parseInt(quantityInput.value);
        if (isNaN(quantity) || quantity < 1) {
            quantityInput.value = 1;
        }
    }
}

// Add to cart functionality
function addToCart() {
    const quantityInput = document.getElementById("quantity");
    const quantity = quantityInput ? parseInt(quantityInput.value) : 1;

    // Simulate adding to cart
    alert(`Đã thêm ${quantity} sản phẩm vào giỏ hàng!`);
}

// Buy now functionality
function buyNow() {
    const quantityInput = document.getElementById("quantity");
    const quantity = quantityInput ? parseInt(quantityInput.value) : 1;

    // Simulate buy now
    alert(`Chức năng mua ngay với ${quantity} sản phẩm sẽ được triển khai sau!`);
}

// Make functions globally available
window.changePage = changePage;
window.selectImage = selectImage;
