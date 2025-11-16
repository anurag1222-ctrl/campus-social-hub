// js/global-chat.js - FIXED VERSION
let currentUser = null;
let realtimeSubscription = null;

document.addEventListener('DOMContentLoaded', function() {
    currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser) {
        window.location.href = 'index.html';
        return;
    }
    
    loadMessages();
    setupRealtime();
    setupMessageInput();
});

function setupMessageInput() {
    const messageInput = document.getElementById('messageInput');
    const sendBtn = document.getElementById('sendBtn');
    
    messageInput.addEventListener('input', function() {
        sendBtn.disabled = !this.value.trim();
    });
    
    messageInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });
    
    // Focus input on load
    messageInput.focus();
}

// ✅ FIXED: Correct JOIN query
async function loadMessages() {
    try {
        console.log('Loading messages...');
        
        const { data: messages, error } = await supabase
            .from('global_messages')
            .select(`
                id,
                message,
                created_at,
                users!inner (
                    id,
                    name,
                    username,
                    avatar_url
                )
            `)
            .order('created_at', { ascending: true })
            .limit(100);
            
        if (error) {
            console.error('Error loading messages:', error);
            throw error;
        }
        
        console.log('Messages loaded:', messages);
        displayMessages(messages || []);
        
    } catch (error) {
        console.error('Error loading messages:', error);
        showError('Failed to load messages');
    }
}

function displayMessages(messages) {
    const container = document.getElementById('messagesContainer');
    
    if (messages.length === 0) {
        container.innerHTML = `
            <div class="welcome-message">
                <div class="welcome-icon">💬</div>
                <h3>Global Discussion</h3>
                <p>Start a conversation with the campus community</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = messages.map(message => {
        const isOwn = message.users.id === currentUser.id;
        const userName = message.users?.name || message.users?.username || 'Unknown';
        const time = formatTime(message.created_at);
        
        return `
            <div class="message ${isOwn ? 'own-message' : ''}">
                <div class="message-avatar">
                    ${message.users?.avatar_url ? 
                        `<img src="${message.users.avatar_url}" alt="${userName}">` : 
                        '<div class="avatar-placeholder">👤</div>'
                    }
                </div>
                <div class="message-content">
                    <div class="message-header">
                        <span class="message-sender">${userName}</span>
                        <span class="message-time">${time}</span>
                    </div>
                    <div class="message-text">${escapeHtml(message.message)}</div>
                </div>
            </div>
        `;
    }).join('');
    
    // Scroll to bottom
    container.scrollTop = container.scrollHeight;
}

// ✅ FIXED: Added user validation
async function sendMessage() {
    const messageInput = document.getElementById('messageInput');
    const sendBtn = document.getElementById('sendBtn');
    const message = messageInput.value.trim();
    
    // ✅ FIX: User validation
    if (!currentUser || !currentUser.id) {
        alert("You must be logged in to send messages");
        window.location.href = 'index.html';
        return;
    }
    
    if (!message) return;
    
    // Disable input while sending
    messageInput.disabled = true;
    sendBtn.disabled = true;
    sendBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
    
    try {
        console.log('Sending message:', message);
        
        const { data, error } = await supabase
            .from('global_messages')
            .insert([
                {
                    user_id: currentUser.id,
                    message: message,
                    created_at: new Date().toISOString()
                }
            ])
            .select();
            
        if (error) {
            console.error('Error sending message:', error);
            throw error;
        }
        
        console.log('Message sent successfully:', data);
        messageInput.value = '';
        
    } catch (error) {
        console.error('Error sending message:', error);
        showError('Failed to send message: ' + error.message);
    } finally {
        // Re-enable input
        messageInput.disabled = false;
        sendBtn.disabled = false;
        sendBtn.innerHTML = '<i class="fas fa-paper-plane"></i>';
        messageInput.focus();
    }
}

function setupRealtime() {
    // Remove existing subscription if any
    if (realtimeSubscription) {
        supabase.removeChannel(realtimeSubscription);
    }
    
    realtimeSubscription = supabase
        .channel('global-chat')
        .on('postgres_changes', 
            { 
                event: 'INSERT', 
                schema: 'public', 
                table: 'global_messages' 
            }, 
            (payload) => {
                console.log('New message received:', payload);
                // Reload messages to show the new one
                loadMessages();
            }
        )
        .subscribe((status) => {
            console.log('Realtime subscription status:', status);
        });
}

function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-toast';
    errorDiv.innerHTML = `
        <i class="fas fa-exclamation-circle"></i>
        <span>${message}</span>
    `;
    document.body.appendChild(errorDiv);
    
    setTimeout(() => {
        errorDiv.remove();
    }, 3000);
}

// Helper functions
function formatTime(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return Math.floor(diff / 60000) + 'm ago';
    if (diff < 86400000) return Math.floor(diff / 3600000) + 'h ago';
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Cleanup on page unload
window.addEventListener('beforeunload', function() {
    if (realtimeSubscription) {
        supabase.removeChannel(realtimeSubscription);
    }
});