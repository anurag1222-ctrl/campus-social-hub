// js/common.js
document.addEventListener('DOMContentLoaded', function() {
    // Check authentication on all pages except login and contact
    const currentPath = window.location.pathname;
    const isLoginPage = currentPath.includes('index.html') || currentPath === '/' || currentPath.endsWith('/');
    const isContactPage = currentPath.includes('contact-admin.html');
    
    if (!isLoginPage && !isContactPage) {
        checkPageAuth();
    }
});

function checkPageAuth() {
    const currentUser = localStorage.getItem('currentUser');
    
    if (!currentUser) {
        window.location.href = 'index.html';
        return;
    }
    
    const user = JSON.parse(currentUser);
    
    // Hide admin elements for non-admin users
    if (user.role !== 'admin') {
        const adminElements = document.querySelectorAll('.admin-only');
        adminElements.forEach(el => {
            el.style.display = 'none';
        });
        
        // Also redirect if trying to access admin page
        if (window.location.pathname.includes('admin.html')) {
            window.location.href = 'feed.html';
        }
    }
    
    // Update UI with user info
    updateUserInfo(user);
}

function updateUserInfo(user) {
    const profileLinks = document.querySelectorAll('.profile-link');
    profileLinks.forEach(link => {
        if (link.tagName === 'A') {
            link.textContent = user.name || user.username;
        }
    });
}