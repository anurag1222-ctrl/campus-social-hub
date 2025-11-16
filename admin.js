// js/admin.js - COMPLETE FINAL VERSION
document.addEventListener('DOMContentLoaded', function() {
    // Verify admin access
    const currentUser = localStorage.getItem('currentUser');
    if (!currentUser) {
        window.location.href = 'index.html';
        return;
    }
    
    const user = JSON.parse(currentUser);
    if (user.role !== 'admin') {
        window.location.href = 'feed.html';
        return;
    }
    
    // Load admin dashboard stats
    loadAdminStats();
});

async function loadAdminStats() {
    try {
        // Load user count
        const { data: users, error: usersError } = await supabase
            .from('users')
            .select('*');
        if (!usersError) {
            document.getElementById('totalUsers').textContent = users ? users.length : 0;
        }

        // Load pending groups count
        const { data: pendingGroups, error: groupsError } = await supabase
            .from('groups')
            .select('*')
            .eq('status', 'pending');
        if (!groupsError) {
            document.getElementById('pendingGroups').textContent = pendingGroups ? pendingGroups.length : 0;
        }

        // Load active polls count
        const { data: polls, error: pollsError } = await supabase
            .from('polls')
            .select('*');
        if (!pollsError) {
            document.getElementById('activePolls').textContent = polls ? polls.length : 0;
        }

        // Load materials count
        const { data: materials, error: materialsError } = await supabase
            .from('materials')
            .select('*');
        if (!materialsError) {
            document.getElementById('totalMaterials').textContent = materials ? materials.length : 0;
        }

    } catch (error) {
        console.error('Error loading admin stats:', error);
    }
}

function showSection(section) {
    const adminSections = document.getElementById('adminSections');
    
    switch(section) {
        case 'users':
            adminSections.innerHTML = `
                <div class="section-content">
                    <div class="section-header">
                        <h2><i class="fas fa-users"></i> User Management</h2>
                        <button class="btn-primary" onclick="showCreateUserModal()">
                            <i class="fas fa-plus"></i> Add User
                        </button>
                    </div>
                    <div class="user-list">
                        <!-- User list will be loaded here -->
                    </div>
                </div>
            `;
            loadUsers();
            break;
            
        case 'groups':
            adminSections.innerHTML = `
                <div class="section-content">
                    <div class="section-header">
                        <h2><i class="fas fa-comments"></i> Group Management</h2>
                        <button class="btn-primary" onclick="showCreateGroupModal()">
                            <i class="fas fa-plus"></i> Create Group
                        </button>
                    </div>
                    <div class="tabs">
                        <button class="tab-btn active" onclick="switchGroupTab('pending')">Pending Approval</button>
                        <button class="tab-btn" onclick="switchGroupTab('active')">Active Groups</button>
                    </div>
                    <div class="group-list" id="groupList">
                        <!-- Group list will be loaded here -->
                    </div>
                </div>
            `;
            loadPendingGroups();
            break;
            
        case 'polls':
            adminSections.innerHTML = `
                <div class="section-content">
                    <div class="section-header">
                        <h2><i class="fas fa-chart-bar"></i> Poll Management</h2>
                        <button class="btn-primary" onclick="showCreatePollModal()">
                            <i class="fas fa-plus"></i> Create Poll
                        </button>
                    </div>
                    <div class="poll-list">
                        <!-- Poll list will be loaded here -->
                    </div>
                </div>
            `;
            loadPolls();
            break;
            
        case 'materials':
            adminSections.innerHTML = `
                <div class="section-content">
                    <div class="section-header">
                        <h2><i class="fas fa-file-alt"></i> Study Materials</h2>
                        <button class="btn-primary" onclick="showUploadMaterialModal()">
                            <i class="fas fa-upload"></i> Upload Material
                        </button>
                    </div>
                    <div class="materials-list">
                        <!-- Materials list will be loaded here -->
                    </div>
                </div>
            `;
            loadAdminMaterials();
            break;
            
        case 'tests':
            adminSections.innerHTML = `
                <div class="section-content">
                    <div class="section-header">
                        <h2><i class="fas fa-tasks"></i> Test Management</h2>
                        <button class="btn-primary" onclick="showCreateTestModal()">
                            <i class="fas fa-plus"></i> Create Test
                        </button>
                    </div>
                    <div class="test-list">
                        <!-- Test list will be loaded here -->
                    </div>
                </div>
            `;
            loadTests();
            break;
    }
}

// User Management Functions
async function loadUsers() {
    try {
        const { data: users, error } = await supabase
            .from('users')
            .select('*')
            .order('created_at', { ascending: false });
            
        if (error) throw error;
        
        const userList = document.querySelector('.user-list');
        userList.innerHTML = users.map(user => `
            <div class="user-item">
                <div class="user-avatar">
                    ${user.avatar_url ? 
                        `<img src="${user.avatar_url}" alt="${user.name}">` : 
                        '<div class="avatar-placeholder">👤</div>'
                    }
                </div>
                <div class="user-info">
                    <h4>${user.name || user.username}</h4>
                    <p>@${user.username} • ${user.role} • Semester ${user.semester}</p>
                    <p class="user-bio">${user.bio || 'No bio provided'}</p>
                    <small>Joined: ${new Date(user.created_at).toLocaleDateString()}</small>
                </div>
                <div class="user-actions">
                    ${user.role !== 'admin' ? `
                        <button onclick="deleteUser('${user.id}')" class="btn-danger">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    ` : `
                        <span class="admin-badge">Administrator</span>
                    `}
                </div>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Error loading users:', error);
    }
}

async function deleteUser(userId) {
    if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
        return;
    }
    
    try {
        const { error } = await supabase
            .from('users')
            .delete()
            .eq('id', userId);
            
        if (error) throw error;
        
        alert('User deleted successfully!');
        loadUsers();
        loadAdminStats();
        
    } catch (error) {
        console.error('Error deleting user:', error);
        alert('Error deleting user. Please try again.');
    }
}

// Group Management Functions
async function loadPendingGroups() {
    try {
        const { data: groups, error } = await supabase
            .from('groups')
            .select(`
                *,
                users:created_by(name, username)
            `)
            .eq('status', 'pending')
            .order('created_at', { ascending: false });
            
        if (error) throw error;
        
        const groupList = document.getElementById('groupList');
        if (!groups || groups.length === 0) {
            groupList.innerHTML = '<p class="no-data">No groups pending approval.</p>';
            return;
        }
        
        groupList.innerHTML = groups.map(group => `
            <div class="group-item pending">
                <div class="group-info">
                    <h4>${group.name}</h4>
                    <p>${group.description || 'No description'}</p>
                    <div class="group-meta">
                        <span>Type: ${group.type}</span>
                        <span>Created by: ${group.users?.name || group.users?.username}</span>
                        <span>Created: ${new Date(group.created_at).toLocaleDateString()}</span>
                    </div>
                </div>
                <div class="group-actions">
                    <button onclick="approveGroup('${group.id}')" class="btn-success">
                        <i class="fas fa-check"></i> Approve
                    </button>
                    <button onclick="rejectGroup('${group.id}')" class="btn-danger">
                        <i class="fas fa-times"></i> Reject
                    </button>
                </div>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Error loading pending groups:', error);
    }
}

async function loadActiveGroups() {
    try {
        const { data: groups, error } = await supabase
            .from('groups')
            .select(`
                *,
                users:created_by(name, username)
            `)
            .eq('status', 'active')
            .order('created_at', { ascending: false });
            
        if (error) throw error;
        
        const groupList = document.getElementById('groupList');
        if (!groups || groups.length === 0) {
            groupList.innerHTML = '<p class="no-data">No active groups.</p>';
            return;
        }
        
        groupList.innerHTML = groups.map(group => `
            <div class="group-item active">
                <div class="group-info">
                    <h4>${group.name}</h4>
                    <p>${group.description || 'No description'}</p>
                    <div class="group-meta">
                        <span>Type: ${group.type}</span>
                        <span>Created by: ${group.users?.name || group.users?.username}</span>
                        <span>Created: ${new Date(group.created_at).toLocaleDateString()}</span>
                    </div>
                </div>
                <div class="group-actions">
                    <button onclick="viewGroup('${group.id}')" class="btn-secondary">
                        <i class="fas fa-eye"></i> View
                    </button>
                    <button onclick="deleteGroup('${group.id}')" class="btn-danger">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Error loading active groups:', error);
    }
}

function switchGroupTab(tab) {
    const tabs = document.querySelectorAll('.tab-btn');
    tabs.forEach(t => t.classList.remove('active'));
    event.target.classList.add('active');
    
    if (tab === 'pending') {
        loadPendingGroups();
    } else {
        loadActiveGroups();
    }
}

async function approveGroup(groupId) {
    try {
        const { error } = await supabase
            .from('groups')
            .update({ status: 'active' })
            .eq('id', groupId);
            
        if (error) throw error;
        
        alert('Group approved successfully!');
        loadPendingGroups();
        loadAdminStats();
        
    } catch (error) {
        console.error('Error approving group:', error);
        alert('Error approving group. Please try again.');
    }
}

async function rejectGroup(groupId) {
    if (!confirm('Are you sure you want to reject this group? This action cannot be undone.')) {
        return;
    }
    
    try {
        const { error } = await supabase
            .from('groups')
            .delete()
            .eq('id', groupId);
            
        if (error) throw error;
        
        alert('Group rejected and deleted!');
        loadPendingGroups();
        loadAdminStats();
        
    } catch (error) {
        console.error('Error rejecting group:', error);
        alert('Error rejecting group. Please try again.');
    }
}

// Poll Management Functions
async function loadPolls() {
    try {
        const { data: polls, error } = await supabase
            .from('polls')
            .select(`
                *,
                users:created_by(name),
                poll_votes(count)
            `)
            .order('created_at', { ascending: false });
            
        if (error) throw error;
        
        const pollList = document.querySelector('.poll-list');
        if (!polls || polls.length === 0) {
            pollList.innerHTML = '<p class="no-data">No polls created yet.</p>';
            return;
        }
        
        pollList.innerHTML = polls.map(poll => `
            <div class="poll-item">
                <div class="poll-info">
                    <h4>${poll.question}</h4>
                    <div class="poll-options">
                        ${poll.options.map((option, index) => `
                            <div class="poll-option">${String.fromCharCode(65 + index)}. ${option}</div>
                        `).join('')}
                    </div>
                    <div class="poll-meta">
                        <span>Created by: ${poll.users?.name}</span>
                        <span>Total votes: ${poll.poll_votes?.[0]?.count || 0}</span>
                        <span>Created: ${new Date(poll.created_at).toLocaleDateString()}</span>
                    </div>
                </div>
                <div class="poll-actions">
                    <button onclick="viewPollResults('${poll.id}')" class="btn-secondary">
                        <i class="fas fa-chart-bar"></i> Results
                    </button>
                    <button onclick="deletePoll('${poll.id}')" class="btn-danger">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Error loading polls:', error);
    }
}

// Material Management Functions
async function loadAdminMaterials() {
    try {
        const materialsList = document.querySelector('.materials-list');
        
        // Load from database
        const { data: materials, error } = await supabase
            .from('materials')
            .select('*')
            .order('uploaded_at', { ascending: false });
            
        if (error) {
            console.error('Database error:', error);
            throw error;
        }
        
        if (!materials || materials.length === 0) {
            materialsList.innerHTML = '<p class="no-data">No materials uploaded yet.</p>';
            return;
        }
        
        materialsList.innerHTML = materials.map(material => `
            <div class="material-item">
                <div class="material-icon">
                    ${getFileIcon(material.file_name)}
                </div>
                <div class="material-info">
                    <h4>${material.title}</h4>
                    <p>${material.description || 'No description'}</p>
                    <div class="material-meta">
                        <span>Subject: ${material.subject}</span>
                        <span>Type: ${material.file_name.split('.').pop().toUpperCase()}</span>
                        <span>Uploaded: ${new Date(material.uploaded_at).toLocaleDateString()}</span>
                    </div>
                </div>
                <div class="material-actions">
                    ${material.file_url ? `
                        <a href="${material.file_url}" target="_blank" class="btn-secondary">
                            <i class="fas fa-eye"></i> View
                        </a>
                        <a href="${material.file_url}" download="${material.file_name}" class="btn-primary">
                            <i class="fas fa-download"></i> Download
                        </a>
                    ` : `
                        <button class="btn-secondary" disabled>
                            <i class="fas fa-eye"></i> No File
                        </button>
                    `}
                    <button onclick="deleteMaterialRecord('${material.id}')" class="btn-danger">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Error loading materials:', error);
        document.querySelector('.materials-list').innerHTML = `
            <div class="error">
                <p>Error loading materials: ${error.message}</p>
                <button class="btn-primary" onclick="createSampleMaterials()">
                    Create Sample Materials
                </button>
            </div>
        `;
    }
}

// Test Management Functions
async function loadTests() {
    try {
        const { data: tests, error } = await supabase
            .from('tests')
            .select('*')
            .order('created_at', { ascending: false });
            
        if (error) throw error;
        
        const testList = document.querySelector('.test-list');
        if (!tests || tests.length === 0) {
            testList.innerHTML = '<p class="no-data">No tests created yet.</p>';
            return;
        }
        
        testList.innerHTML = tests.map(test => `
            <div class="test-item">
                <div class="test-info">
                    <h4>${test.title}</h4>
                    <p>Subject: ${test.subject} • Duration: ${test.duration} minutes</p>
                    <div class="test-meta">
                        <span>Questions: ${test.questions ? test.questions.length : 0}</span>
                        <span>Created: ${new Date(test.created_at).toLocaleDateString()}</span>
                    </div>
                </div>
                <div class="test-actions">
                    <button onclick="viewTest('${test.id}')" class="btn-secondary">
                        <i class="fas fa-eye"></i> View
                    </button>
                    <button onclick="deleteTest('${test.id}')" class="btn-danger">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Error loading tests:', error);
    }
}

// MODAL FUNCTIONS
function showCreateUserModal() {
    createModal(`
        <div class="modal-header">
            <h3><i class="fas fa-user-plus"></i> Add New User</h3>
            <span class="close" onclick="closeModal()">&times;</span>
        </div>
        <form onsubmit="handleCreateUser(event)">
            <div class="form-group">
                <label for="newUsername">Username *</label>
                <input type="text" id="newUsername" required>
            </div>
            <div class="form-group">
                <label for="newPassword">Password *</label>
                <input type="password" id="newPassword" required>
            </div>
            <div class="form-group">
                <label for="newName">Full Name</label>
                <input type="text" id="newName">
            </div>
            <div class="form-group">
                <label for="newRole">Role *</label>
                <select id="newRole" required>
                    <option value="student">Student</option>
                    <option value="admin">Admin</option>
                </select>
            </div>
            <div class="form-group">
                <label for="newSemester">Semester</label>
                <select id="newSemester">
                    <option value="1">Semester 1</option>
                    <option value="2">Semester 2</option>
                    <option value="3">Semester 3</option>
                    <option value="4">Semester 4</option>
                    <option value="5">Semester 5</option>
                    <option value="6">Semester 6</option>
                </select>
            </div>
            <div class="form-actions">
                <button type="button" class="btn-secondary" onclick="closeModal()">Cancel</button>
                <button type="submit" class="btn-primary">Create User</button>
            </div>
        </form>
    `);
}

function showCreateGroupModal() {
    createModal(`
        <div class="modal-header">
            <h3><i class="fas fa-comments"></i> Create New Group</h3>
            <span class="close" onclick="closeModal()">&times;</span>
        </div>
        <form onsubmit="handleCreateGroup(event)">
            <div class="form-group">
                <label for="groupName">Group Name *</label>
                <input type="text" id="groupName" required>
            </div>
            <div class="form-group">
                <label for="groupType">Group Type *</label>
                <select id="groupType" required>
                    <option value="educational">General Educational Discussion</option>
                    <option value="subject">Subject-specific</option>
                    <option value="poll">Poll Discussion</option>
                </select>
            </div>
            <div class="form-group">
                <label for="groupDescription">Description</label>
                <textarea id="groupDescription" rows="3"></textarea>
            </div>
            <div class="form-actions">
                <button type="button" class="btn-secondary" onclick="closeModal()">Cancel</button>
                <button type="submit" class="btn-primary">Create Group</button>
            </div>
        </form>
    `);
}

function showCreatePollModal() {
    createModal(`
        <div class="modal-header">
            <h3><i class="fas fa-chart-bar"></i> Create New Poll</h3>
            <span class="close" onclick="closeModal()">&times;</span>
        </div>
        <form onsubmit="handleCreatePoll(event)">
            <div class="form-group">
                <label for="pollQuestion">Poll Question *</label>
                <input type="text" id="pollQuestion" required placeholder="What topic should we discuss this week?">
            </div>
            <div class="form-group">
                <label>Options * (Minimum 2)</label>
                <input type="text" id="pollOption1" required placeholder="Option 1">
                <input type="text" id="pollOption2" required placeholder="Option 2">
                <input type="text" id="pollOption3" placeholder="Option 3 (Optional)">
                <input type="text" id="pollOption4" placeholder="Option 4 (Optional)">
            </div>
            <div class="form-actions">
                <button type="button" class="btn-secondary" onclick="closeModal()">Cancel</button>
                <button type="submit" class="btn-primary">Create Poll</button>
            </div>
        </form>
    `);
}

function showUploadMaterialModal() {
    createModal(`
        <div class="modal-header">
            <h3><i class="fas fa-upload"></i> Upload Study Material</h3>
            <span class="close" onclick="closeModal()">&times;</span>
        </div>
        <form onsubmit="handleUploadMaterial(event)">
            <div class="form-group">
                <label for="materialTitle">Title *</label>
                <input type="text" id="materialTitle" required>
            </div>
            <div class="form-group">
                <label for="materialSubject">Subject *</label>
                <select id="materialSubject" required>
                    <option value="dbms">Database Management System</option>
                    <option value="os">Operating Systems</option>
                    <option value="cpp">C++ Programming</option>
                    <option value="python">Python Programming</option>
                    <option value="java">Java Programming</option>
                    <option value="web">Web Development</option>
                </select>
            </div>
            <div class="form-group">
                <label for="materialFile">File * (PDF, DOC, PPT, Images)</label>
                <input type="file" id="materialFile" accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png" required>
            </div>
            <div class="form-actions">
                <button type="button" class="btn-secondary" onclick="closeModal()">Cancel</button>
                <button type="submit" class="btn-primary">Upload Material</button>
            </div>
        </form>
    `);
}

function showCreateTestModal() {
    createModal(`
        <div class="modal-header">
            <h3><i class="fas fa-tasks"></i> Create New Test</h3>
            <span class="close" onclick="closeModal()">&times;</span>
        </div>
        <form onsubmit="handleCreateTest(event)">
            <div class="form-group">
                <label for="testTitle">Test Title *</label>
                <input type="text" id="testTitle" required>
            </div>
            <div class="form-group">
                <label for="testSubject">Subject *</label>
                <select id="testSubject" required>
                    <option value="dbms">Database Management System</option>
                    <option value="os">Operating Systems</option>
                    <option value="cpp">C++ Programming</option>
                    <option value="python">Python Programming</option>
                </select>
            </div>
            <div class="form-group">
                <label for="testDuration">Duration (minutes) *</label>
                <input type="number" id="testDuration" min="5" max="180" value="30" required>
            </div>
            <div class="form-actions">
                <button type="button" class="btn-secondary" onclick="closeModal()">Cancel</button>
                <button type="submit" class="btn-primary">Create Test</button>
            </div>
        </form>
    `);
}

// Modal Utility Functions
function createModal(content) {
    // Remove existing modal if any
    const existingModal = document.getElementById('adminModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    const modal = document.createElement('div');
    modal.id = 'adminModal';
    modal.className = 'modal';
    modal.style.display = 'block';
    modal.innerHTML = `
        <div class="modal-content">
            ${content}
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Close modal when clicking outside
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            closeModal();
        }
    });
}

function closeModal() {
    const modal = document.getElementById('adminModal');
    if (modal) {
        modal.remove();
    }
}

// FORM HANDLERS
async function handleCreatePoll(e) {
    e.preventDefault();
    
    const question = document.getElementById('pollQuestion').value;
    const options = [
        document.getElementById('pollOption1').value,
        document.getElementById('pollOption2').value,
        document.getElementById('pollOption3').value,
        document.getElementById('pollOption4').value
    ].filter(opt => opt && opt.trim() !== '');
    
    if (options.length < 2) {
        alert('Please provide at least 2 options.');
        return;
    }
    
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating...';
    submitBtn.disabled = true;
    
    try {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        
        const { data: poll, error } = await supabase
            .from('polls')
            .insert([
                {
                    question: question,
                    options: options,
                    created_by: currentUser.id,
                    status: 'active'
                }
            ])
            .select()
            .single();
            
        if (error) throw error;
        
        alert('✅ Poll created successfully! Students can now vote.');
        closeModal();
        loadPolls();
        loadAdminStats();
        
    } catch (error) {
        console.error('Error creating poll:', error);
        alert('❌ Error creating poll: ' + error.message);
    } finally {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
}

async function handleUploadMaterial(e) {
    e.preventDefault();
    
    const title = document.getElementById('materialTitle').value;
    const subject = document.getElementById('materialSubject').value;
    const fileInput = document.getElementById('materialFile');
    const file = fileInput.files[0];
    
    if (!file) {
        alert('Please select a file to upload.');
        return;
    }
    
    // Check file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
        alert('File size must be less than 10MB.');
        return;
    }
    
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Uploading...';
    submitBtn.disabled = true;
    
    try {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        
        // Try simple approach - just store metadata
        const { data: material, error } = await supabase
            .from('materials')
            .insert([
                {
                    title: title,
                    subject: subject,
                    description: "Study material",
                    file_path: `materials/${subject}/${file.name}`,
                    file_name: file.name,
                    file_url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf", // Demo URL
                    file_size: file.size,
                    uploaded_by: currentUser.id
                }
            ])
            .select()
            .single();
            
        if (error) throw error;
        
        alert('✅ Material record created successfully! (File upload simplified)');
        closeModal();
        loadAdminMaterials();
        loadAdminStats();
        
    } catch (error) {
        console.error('Error creating material:', error);
        alert('❌ Error: ' + error.message + '\n\nTry the manual method instead.');
    } finally {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
}

// MANUAL CONTROL FUNCTIONS
function createPollManually() {
    const question = prompt("Enter poll question:");
    if (!question) return;
    
    const option1 = prompt("Enter option 1:");
    const option2 = prompt("Enter option 2:");
    const option3 = prompt("Enter option 3 (or leave empty):");
    const option4 = prompt("Enter option 4 (or leave empty):");
    
    if (!option1 || !option2) {
        alert("At least 2 options are required!");
        return;
    }
    
    const options = [option1, option2];
    if (option3) options.push(option3);
    if (option4) options.push(option4);
    
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    
    supabase
        .from('polls')
        .insert([
            {
                question: question,
                options: options,
                created_by: currentUser.id,
                status: 'active'
            }
        ])
        .then(({ error }) => {
            if (error) {
                console.error('Error creating poll:', error);
                alert('❌ Error creating poll: ' + error.message);
            } else {
                alert('✅ Poll created successfully!');
                if (document.querySelector('.poll-list')) {
                    loadPolls();
                }
                loadAdminStats();
            }
        });
}

function uploadMaterialManually() {
    const title = prompt("Enter material title:");
    if (!title) return;
    
    const subject = prompt("Enter subject (dbms, os, cpp, python, java, web):");
    if (!subject) return;
    
    const description = prompt("Enter description (optional):") || "Study material";
    const fileName = prompt("Enter file name:") || `${title}.pdf`;
    
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    
    supabase
        .from('materials')
        .insert([
            {
                title: title,
                subject: subject,
                description: description,
                file_path: `manual/${fileName}`,
                file_name: fileName,
                file_url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
                file_size: 1024000,
                uploaded_by: currentUser.id
            }
        ])
        .then(({ error }) => {
            if (error) {
                console.error('Error adding material:', error);
                alert('❌ Error adding material: ' + error.message);
            } else {
                alert('✅ Material added successfully!');
                if (document.querySelector('.materials-list')) {
                    loadAdminMaterials();
                }
                loadAdminStats();
            }
        });
}

async function createSampleMaterials() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    
    const sampleMaterials = [
        {
            title: "DBMS Complete Notes",
            subject: "dbms",
            description: "Complete Database Management System notes",
            file_url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
            file_name: "dbms_notes.pdf"
        },
        {
            title: "Operating Systems Guide",
            subject: "os", 
            description: "Operating Systems fundamentals and concepts",
            file_url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
            file_name: "os_guide.pdf"
        },
        {
            title: "Python Programming",
            subject: "python",
            description: "Python programming basics and advanced topics",
            file_url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
            file_name: "python_tutorial.pdf"
        }
    ];
    
    try {
        for (const material of sampleMaterials) {
            const { error } = await supabase
                .from('materials')
                .insert([
                    {
                        ...material,
                        file_path: `samples/${material.file_name}`,
                        file_size: 1024000,
                        uploaded_by: currentUser.id
                    }
                ]);
                
            if (error) {
                console.error('Error creating sample:', error);
            }
        }
        
        alert('✅ Sample materials created!');
        loadAdminMaterials();
        loadAdminStats();
        
    } catch (error) {
        alert('❌ Error creating samples: ' + error.message);
    }
}

// DELETE FUNCTIONS
async function deletePoll(pollId) {
    if (!confirm('Are you sure you want to delete this poll? This will also delete all votes for this poll.')) {
        return;
    }
    
    try {
        // First delete all votes for this poll
        const { error: votesError } = await supabase
            .from('poll_votes')
            .delete()
            .eq('poll_id', pollId);
            
        if (votesError) {
            console.error('Error deleting poll votes:', votesError);
        }
        
        // Then delete the poll
        const { error } = await supabase
            .from('polls')
            .delete()
            .eq('id', pollId);
            
        if (error) throw error;
        
        alert('✅ Poll deleted successfully!');
        
        // Reload the polls list if we're on the polls section
        if (document.querySelector('.poll-list')) {
            loadPolls();
        }
        loadAdminStats();
        
    } catch (error) {
        console.error('Error deleting poll:', error);
        alert('❌ Error deleting poll: ' + error.message);
    }
}

async function deleteMaterialRecord(materialId) {
    if (!confirm('Are you sure you want to delete this material?')) {
        return;
    }
    
    try {
        // Delete from database
        const { error } = await supabase
            .from('materials')
            .delete()
            .eq('id', materialId);
            
        if (error) throw error;
        
        alert('✅ Material deleted successfully!');
        loadAdminMaterials();
        loadAdminStats();
        
    } catch (error) {
        console.error('Error deleting material:', error);
        alert('❌ Error deleting material: ' + error.message);
    }
}

// TESTING FUNCTIONS
async function testDatabaseConnection() {
    try {
        // Test users table
        const { data: users, error: usersError } = await supabase
            .from('users')
            .select('count')
            .limit(1);
            
        // Test polls table
        const { data: polls, error: pollsError } = await supabase
            .from('polls')
            .select('count')
            .limit(1);
            
        // Test materials table
        const { data: materials, error: materialsError } = await supabase
            .from('materials')
            .select('count')
            .limit(1);
            
        let message = 'Database Connection Test:\n\n';
        message += `Users table: ${usersError ? '❌ ' + usersError.message : '✅ Working'}\n`;
        message += `Polls table: ${pollsError ? '❌ ' + pollsError.message : '✅ Working'}\n`;
        message += `Materials table: ${materialsError ? '❌ ' + materialsError.message : '✅ Working'}\n`;
        
        alert(message);
        
    } catch (error) {
        alert('Connection test failed: ' + error.message);
    }
}

async function testMaterialsConnection() {
    try {
        // Test database
        const { data: dbMaterials, error: dbError } = await supabase
            .from('materials')
            .select('count')
            .limit(1);
            
        let message = 'Materials System Test:\n\n';
        message += `Database: ${dbError ? '❌ ' + dbError.message : '✅ Working'}\n`;
        message += `\nTip: Use manual methods if file upload has issues.`;
        
        alert(message);
        
    } catch (error) {
        alert('Test failed: ' + error.message);
    }
}

// HELPER FUNCTIONS
function getFileIcon(filename) {
    const ext = filename.split('.').pop().toLowerCase();
    const icons = {
        pdf: '📄',
        doc: '📝',
        docx: '📝',
        ppt: '📊',
        pptx: '📊',
        jpg: '🖼️',
        jpeg: '🖼️',
        png: '🖼️'
    };
    return icons[ext] || '📎';
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// PLACEHOLDER FUNCTIONS
async function handleCreateUser(e) {
    e.preventDefault();
    alert('Create User functionality would be implemented here');
    closeModal();
}

async function handleCreateGroup(e) {
    e.preventDefault();
    alert('Create Group functionality would be implemented here');
    closeModal();
}

async function handleCreateTest(e) {
    e.preventDefault();
    alert('Create Test functionality would be implemented here');
    closeModal();
}

function viewGroup(groupId) {
    alert(`View group ${groupId} functionality`);
}

function deleteGroup(groupId) {
    if (confirm('Delete this group?')) {
        alert(`Delete group ${groupId} functionality`);
    }
}

function viewPollResults(pollId) {
    alert(`View poll results ${pollId} functionality`);
}

function viewTest(testId) {
    alert(`View test ${testId} functionality`);
}

function deleteTest(testId) {
    if (confirm('Delete this test?')) {
        alert(`Delete test ${testId} functionality`);
    }
}