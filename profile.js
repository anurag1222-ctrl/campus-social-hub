document.addEventListener('DOMContentLoaded', function() {
    loadProfile();
    
    const profileForm = document.getElementById('profileForm');
    if (profileForm) {
        profileForm.addEventListener('submit', handleProfileUpdate);
    }
    
    const avatarUpload = document.getElementById('avatarUpload');
    if (avatarUpload) {
        avatarUpload.addEventListener('change', handleAvatarUpload);
    }
});

async function loadProfile() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    
    if (!currentUser) {
        window.location.href = 'index.html';
        return;
    }
    
    // Populate form with current user data
    document.getElementById('name').value = currentUser.name || '';
    document.getElementById('bio').value = currentUser.bio || '';
    document.getElementById('semester').value = currentUser.semester || '1';
    document.getElementById('profileName').textContent = currentUser.name || currentUser.username;
    document.getElementById('profileUsername').textContent = `@${currentUser.username}`;
    document.getElementById('profileSemester').textContent = `Semester: ${currentUser.semester || 'Not set'}`;
    
    // Load user stats
    await loadUserStats(currentUser.id);
}

async function loadUserStats(userId) {
    try {
        // Count groups joined
        const { data: groups, error: groupsError } = await supabase
            .from('group_members')
            .select('*')
            .eq('user_id', userId);
            
        if (!groupsError) {
            document.getElementById('groupsCount').textContent = groups ? groups.length : 0;
        }
        
        // Count polls voted
        const { data: polls, error: pollsError } = await supabase
            .from('poll_votes')
            .select('*')
            .eq('user_id', userId);
            
        if (!pollsError) {
            document.getElementById('pollsCount').textContent = polls ? polls.length : 0;
        }
        
        // Count tests taken (you'll need to create a test_submissions table)
        document.getElementById('testsCount').textContent = '0';
        
    } catch (error) {
        console.error('Error loading user stats:', error);
    }
}

async function handleProfileUpdate(e) {
    e.preventDefault();
    
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    const name = document.getElementById('name').value;
    const bio = document.getElementById('bio').value;
    const semester = document.getElementById('semester').value;
    
    try {
        const { error } = await supabase
            .from('users')
            .update({
                name: name,
                bio: bio,
                semester: semester,
                updated_at: new Date().toISOString()
            })
            .eq('id', currentUser.id);
            
        if (error) throw error;
        
        // Update local storage
        const updatedUser = {
            ...currentUser,
            name: name,
            bio: bio,
            semester: semester
        };
        localStorage.setItem('currentUser', JSON.stringify(updatedUser));
        
        alert('Profile updated successfully!');
        loadProfile();
        
    } catch (error) {
        console.error('Error updating profile:', error);
        alert('Error updating profile. Please try again.');
    }
}

async function handleAvatarUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    
    try {
        const fileExt = file.name.split('.').pop();
        const fileName = `${currentUser.id}-${Date.now()}.${fileExt}`;
        const filePath = `avatars/${fileName}`;
        
        const { error: uploadError } = await supabase
            .storage
            .from('avatars')
            .upload(filePath, file);
            
        if (uploadError) throw uploadError;
        
        // Get public URL
        const { data: urlData } = supabase
            .storage
            .from('avatars')
            .getPublicUrl(filePath);
            
        // Update user record with avatar URL
        const { error: updateError } = await supabase
            .from('users')
            .update({
                avatar_url: urlData.publicUrl,
                updated_at: new Date().toISOString()
            })
            .eq('id', currentUser.id);
            
        if (updateError) throw updateError;
        
        // Update local storage
        const updatedUser = {
            ...currentUser,
            avatar_url: urlData.publicUrl
        };
        localStorage.setItem('currentUser', JSON.stringify(updatedUser));
        
        // Update avatar display
        const avatarPlaceholder = document.getElementById('avatarPlaceholder');
        avatarPlaceholder.style.backgroundImage = `url(${urlData.publicUrl})`;
        avatarPlaceholder.textContent = '';
        
        alert('Profile picture updated successfully!');
        
    } catch (error) {
        console.error('Error uploading avatar:', error);
        alert('Error uploading profile picture. Please try again.');
    }
}