document.addEventListener('DOMContentLoaded', function() {
    loadGroups();
    
    const createGroupForm = document.getElementById('createGroupForm');
    if (createGroupForm) {
        createGroupForm.addEventListener('submit', handleCreateGroup);
    }
});

async function loadGroups() {
    try {
        const { data: groups, error } = await supabase
            .from('groups')
            .select('*')
            .eq('status', 'active')
            .order('created_at', { ascending: false });
            
        if (error) throw error;
        
        const groupsGrid = document.querySelector('.groups-grid');
        groupsGrid.innerHTML = groups.map(group => `
            <div class="group-card" onclick="openGroupChat('${group.id}')">
                <div class="group-header">
                    <h3>${group.name}</h3>
                    <span class="group-type">${group.type}</span>
                </div>
                <p class="group-description">${group.description || 'Educational discussion group'}</p>
                <div class="group-meta">
                    <span>Members: Loading...</span>
                </div>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Error loading groups:', error);
    }
}

async function handleCreateGroup(e) {
    e.preventDefault();
    
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    const groupName = document.getElementById('groupName').value;
    const groupType = document.getElementById('groupType').value;
    const groupDescription = document.getElementById('groupDescription').value;
    
    try {
        const { data: group, error } = await supabase
            .from('groups')
            .insert([
                {
                    name: groupName,
                    type: groupType,
                    description: groupDescription,
                    created_by: currentUser.id,
                    status: 'pending' // Requires admin approval
                }
            ])
            .select()
            .single();
            
        if (error) throw error;
        
        // Add creator as group owner
        await supabase
            .from('group_members')
            .insert([
                {
                    group_id: group.id,
                    user_id: currentUser.id,
                    role: 'owner'
                }
            ]);
            
        alert('Group created successfully! Waiting for admin approval.');
        closeCreateGroupModal();
        loadGroups();
        
    } catch (error) {
        console.error('Error creating group:', error);
        alert('Error creating group. Please try again.');
    }
}

function showCreateGroupModal() {
    document.getElementById('createGroupModal').style.display = 'block';
}

function closeCreateGroupModal() {
    document.getElementById('createGroupModal').style.display = 'none';
    document.getElementById('createGroupForm').reset();
}

function openGroupChat(groupId) {
    window.location.href = `group-chat.html?group=${groupId}`;
}