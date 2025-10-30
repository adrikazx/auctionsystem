// Mock database (in a real application, this would be a server-side database)
let users = [
    { username: 'buyer1', password: 'pass1', type: 'buyer' },
    { username: 'seller1', password: 'pass1', type: 'seller' }
];

let products = [];
let currentUser = null;

// DOM Elements
const userTypeSection = document.getElementById('userTypeSection');
const buyerCategorySection = document.getElementById('buyerCategorySection');
const productListSection = document.getElementById('productListSection');
const sellerGuideSection = document.getElementById('sellerGuideSection');
const sellerFormSection = document.getElementById('sellerFormSection');
const productList = document.getElementById('productList');
const biddingModal = document.getElementById('biddingModal');
const bidForm = document.getElementById('bidForm');
const sellForm = document.getElementById('sellForm');

let currentUserType = null;
let currentCategory = null;

// User Type Selection
function selectUserType(type) {
    currentUserType = type;
    userTypeSection.classList.add('hidden');
    
    if (type === 'buyer') {
        buyerCategorySection.classList.remove('hidden');
    } else {
        sellerGuideSection.classList.remove('hidden');
    }
}

// Category Selection for Buyers
function selectCategory(category) {
    currentCategory = category;
    buyerCategorySection.classList.add('hidden');
    productListSection.classList.remove('hidden');
    document.getElementById('productListTitle').textContent = 
        `Available ${category === 'antique' ? 'Antique' : 'Daily'} Products`;
    displayProducts(category);
}

// Show Sell Form
function showSellForm() {
    sellerGuideSection.classList.add('hidden');
    sellerFormSection.classList.remove('hidden');
}

// Go Back Function
function goBack() {
    if (productListSection.classList.contains('hidden') === false) {
        productListSection.classList.add('hidden');
        buyerCategorySection.classList.remove('hidden');
    } else if (sellerFormSection.classList.contains('hidden') === false) {
        sellerFormSection.classList.add('hidden');
        sellerGuideSection.classList.remove('hidden');
    }
}

// Sell Form Handler
sellForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const productData = {
        id: Date.now(),
        name: document.getElementById('productName').value,
        description: document.getElementById('productDescription').value,
        type: document.getElementById('productType').value,
        price: parseFloat(document.getElementById('startingPrice').value),
        duration: parseInt(document.getElementById('duration').value),
        seller: currentUser.username,
        endTime: new Date(Date.now() + parseInt(document.getElementById('duration').value) * 3600000),
        bids: []
    };

    // Handle image upload (in a real app, this would upload to a server)
    const imageFile = document.getElementById('productImage').files[0];
    if (imageFile) {
        productData.image = await readFileAsDataURL(imageFile);
    }

    products.push(productData);
    sellForm.reset();
    alert('Product listed successfully!');
});

// Function to read file as Data URL
function readFileAsDataURL(file) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.readAsDataURL(file);
    });
}

// Display Products Function
function displayProducts(category) {
    productList.innerHTML = '';
    const filteredProducts = products.filter(product => 
        (!category || product.type === category) && 
        new Date() < new Date(product.endTime)
    );

    if (filteredProducts.length === 0) {
        productList.innerHTML = '<div class="no-products">No products available in this category</div>';
        return;
    }

    filteredProducts.forEach(product => {
        const card = document.createElement('div');
        card.className = 'product-card';
        card.innerHTML = `
            <img src="${product.image}" alt="${product.name}" class="product-image">
            <div class="product-info">
                <h3>${product.name}</h3>
                <p>${product.description}</p>
                <p class="product-price">Current Bid: $${product.bids.length ? Math.max(...product.bids.map(b => b.amount)) : product.price}</p>
                <p>Time Remaining: ${formatTimeRemaining(product.endTime)}</p>
                <button onclick="openBidding(${product.id})">Place Bid</button>
            </div>
        `;
        productList.appendChild(card);
    });
}

// Format Time Remaining
function formatTimeRemaining(endTime) {
    const total = new Date(endTime) - new Date();
    const hours = Math.floor(total / (1000 * 60 * 60));
    const minutes = Math.floor((total % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
}

// Open Bidding Modal
function openBidding(productId) {
    const product = products.find(p => p.id === productId);
    if (product) {
        biddingModal.classList.remove('hidden');
        document.getElementById('productDetails').innerHTML = `
            <h4>${product.name}</h4>
            <p>Current Bid: $${product.bids.length ? Math.max(...product.bids.map(b => b.amount)) : product.price}</p>
        `;
        
    // Start timer update (pass product id so updateTimer can call auction end handler)
    updateTimer(product.id, product.endTime);
        
        // Set up bid form handler
        bidForm.onsubmit = (e) => {
            e.preventDefault();
            const bidAmount = parseFloat(document.getElementById('bidAmount').value);
            const currentHighest = product.bids.length ? Math.max(...product.bids.map(b => b.amount)) : product.price;
            
            if (bidAmount > currentHighest) {
                product.bids.push({
                    bidder: currentUser.username,
                    amount: bidAmount,
                    time: new Date()
                });
                biddingModal.classList.add('hidden');
                displayProducts();
                alert('Bid placed successfully!');
            } else {
                alert('Bid must be higher than current bid!');
            }
        };
    }
}

// Update Timer Function
function updateTimer(productId, endTime) {
    const timerElement = document.getElementById('timer');
    const timer = setInterval(() => {
        const timeRemaining = formatTimeRemaining(endTime);
        timerElement.textContent = timeRemaining;
        
        if (new Date() >= new Date(endTime)) {
            clearInterval(timer);
            timerElement.textContent = 'Auction Ended';
            handleAuctionEnd(productId);
        }
    }, 1000);
}

// Handle Auction End
function handleAuctionEnd(productId) {
    const product = products.find(p => p.id === productId);
    if (product && product.bids.length) {
        const winner = product.bids.reduce((a, b) => a.amount > b.amount ? a : b);
        if (winner.bidder === currentUser.username) {
            alert(`Congratulations! You've won the auction for ${product.name} with a bid of $${winner.amount}`);
        }
    }
}

// Close Modal Buttons
document.querySelectorAll('.close').forEach(button => {
    button.onclick = function() {
        biddingModal.classList.add('hidden');
    };
});

// Auto-refresh product list every minute
setInterval(displayProducts, 60000);