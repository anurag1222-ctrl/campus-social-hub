// js/auth.js
document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    // Only check auth status on pages that require authentication
    // Don't check on login page itself
    if (!window.location.pathname.includes('index.html')) {
        checkAuthStatus();
    }
});

async function handleLogin(e) {
    e.preventDefault();
    
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    // Show loading state
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Logging in...';
    submitBtn.disabled = true;
    
    try {
        // Query the users table directly
        const { data: user, error } = await supabase
            .from('users')
            .select('*')
            .eq('username', username)
            .eq('password_hash', password) // Simple comparison for MVP
            .single();
            
        if (error) {
            console.error('Login error:', error);
            // Check if it's a "no rows" error (user not found)
            if (error.code === 'PGRST116') {
                alert('Invalid username or password. Please contact administration if you need an account.');
            } else {
                alert('Login failed. Please try again.');
            }
            return;
        }
        
        if (!user) {
            alert('User not found. Please contact administration.');
            return;
        }
        
        // Store user data in localStorage
        localStorage.setItem('currentUser', JSON.stringify(user));
        redirectToDashboard(user.role);
        
    } catch (error) {
        console.error('Login error:', error);
        alert('Login failed. Please try again or contact administration.');
    } finally {
        // Reset button state
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
}

function redirectToDashboard(role) {
    if (role === 'admin') {
        window.location.href = 'admin.html';
    } else {
        window.location.href = 'feed.html';
    }
}

function checkAuthStatus() {
    const currentUser = localStorage.getItem('currentUser');
    
    if (!currentUser) {
        // Redirect to login if not authenticated
        window.location.href = 'index.html';
        return;
    }
    
    // Update UI with user info on authenticated pages
    updateUserInfo(JSON.parse(currentUser));
}

function updateUserInfo(user) {
    const profileLinks = document.querySelectorAll('.profile-link');
    profileLinks.forEach(link => {
        if (link.tagName === 'A') {
            link.textContent = user.name || user.username;
        }
    });
}

function logout() {
    localStorage.removeItem('currentUser');
    window.location.href = 'index.html';
}