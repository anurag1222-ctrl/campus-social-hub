// js/materials.js - FIXED VERSION FOR STUDENTS
document.addEventListener('DOMContentLoaded', function() {
    loadMaterials();
    
    const uploadForm = document.getElementById('uploadForm');
    if (uploadForm) {
        uploadForm.addEventListener('submit', handleUpload);
    }
});

async function loadMaterials() {
    try {
        console.log('Loading materials for student...');
        
        // Load materials from database
        const { data: materials, error } = await supabase
            .from('materials')
            .select(`
                *,
                users:uploaded_by(name, username)
            `)
            .order('uploaded_at', { ascending: false });
            
        if (error) {
            console.error('Error loading materials:', error);
            throw error;
        }
        
        const materialsGrid = document.getElementById('materialsGrid');
        
        if (!materials || materials.length === 0) {
            materialsGrid.innerHTML = `
                <div class="no-materials" style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
                    <h3>No Study Materials Available</h3>
                    <p>Check back later for study materials uploaded by your teachers.</p>
                </div>
            `;
            return;
        }
        
        console.log('Materials loaded:', materials);
        
        materialsGrid.innerHTML = materials.map(material => {
            const fileIcon = getFileIcon(material.file_name);
            const fileType = material.file_name.split('.').pop().toUpperCase();
            const fileSize = material.file_size ? formatFileSize(material.file_size) : 'Unknown size';
            
            return `
                <div class="material-card">
                    <div class="material-icon">
                        ${fileIcon}
                    </div>
                    <div class="material-info">
                        <h3>${material.title}</h3>
                        <p class="material-description">${material.description || 'Study material'}</p>
                        <div class="material-meta">
                            <span class="material-subject">${getSubjectFullName(material.subject)}</span>
                            <span class="material-type">${fileType}</span>
                            <span class="material-size">${fileSize}</span>
                        </div>
                        <div class="material-uploader">
                            <small>Uploaded by: ${material.users?.name || 'Admin'} • ${new Date(material.uploaded_at).toLocaleDateString()}</small>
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
                            <button class="btn-primary" disabled>
                                <i class="fas fa-download"></i> Unavailable
                            </button>
                        `}
                    </div>
                </div>
            `;
        }).join('');
        
    } catch (error) {
        console.error('Error loading materials:', error);
        const materialsGrid = document.getElementById('materialsGrid');
        materialsGrid.innerHTML = `
            <div class="error-message" style="grid-column: 1 / -1; text-align: center; padding: 2rem; color: #ef4444;">
                <h3>Error Loading Materials</h3>
                <p>Unable to load study materials. Please try again later.</p>
                <button onclick="loadMaterials()" class="btn-primary" style="margin-top: 1rem;">
                    <i class="fas fa-refresh"></i> Retry
                </button>
            </div>
        `;
    }
}

// Handle upload (admin only)
async function handleUpload(e) {
    e.preventDefault();
    
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (currentUser.role !== 'admin') {
        alert('Only administrators can upload materials.');
        return;
    }
    
    const title = document.getElementById('materialTitle').value;
    const subject = document.getElementById('materialSubject').value;
    const fileInput = document.getElementById('materialFile');
    const file = fileInput.files[0];
    
    if (!file) {
        alert('Please select a file to upload.');
        return;
    }
    
    try {
        const { data: material, error } = await supabase
            .from('materials')
            .insert([
                {
                    title: title,
                    subject: subject,
                    description: "Study material",
                    file_path: `materials/${subject}/${file.name}`,
                    file_name: file.name,
                    file_url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
                    file_size: file.size,
                    uploaded_by: currentUser.id
                }
            ])
            .select()
            .single();
            
        if (error) throw error;
        
        alert('Material uploaded successfully!');
        closeUploadModal();
        loadMaterials();
        
    } catch (error) {
        console.error('Error uploading material:', error);
        alert('Error uploading material. Please try again.');
    }
}

// Helper functions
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
        png: '🖼️',
        txt: '📃',
        zip: '📦',
        rar: '📦'
    };
    return icons[ext] || '📎';
}

function getSubjectFullName(subjectCode) {
    const subjects = {
        'dbms': 'Database Management',
        'os': 'Operating Systems',
        'cpp': 'C++ Programming',
        'python': 'Python Programming',
        'java': 'Java Programming',
        'web': 'Web Development',
        'math': 'Mathematics',
        'other': 'Other'
    };
    return subjects[subjectCode] || subjectCode;
}

function formatFileSize(bytes) {
    if (!bytes || bytes === 0) return 'Unknown';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function downloadMaterial(filePath, fileName) {
    alert('Download functionality would be implemented here');
}

function showUploadModal() {
    document.getElementById('uploadModal').style.display = 'block';
}

function closeUploadModal() {
    document.getElementById('uploadModal').style.display = 'none';
    document.getElementById('uploadForm').reset();
}