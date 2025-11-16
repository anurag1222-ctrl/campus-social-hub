// js/test.js
document.addEventListener('DOMContentLoaded', function() {
    loadTests();
    
    const createTestForm = document.getElementById('createTestForm');
    if (createTestForm) {
        createTestForm.addEventListener('submit', handleCreateTest);
    }
});

let questionCount = 0;

async function loadTests() {
    try {
        const { data: tests, error } = await supabase
            .from('tests')
            .select('*')
            .order('created_at', { ascending: false });
            
        if (error) throw error;
        
        const testsGrid = document.getElementById('testsGrid');
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        
        if (!tests || tests.length === 0) {
            testsGrid.innerHTML = '<p class="no-tests">No tests available yet.</p>';
            return;
        }
        
        testsGrid.innerHTML = tests.map(test => `
            <div class="test-card">
                <div class="test-header">
                    <h3>${test.title}</h3>
                    <span class="test-subject">${test.subject}</span>
                </div>
                <div class="test-info">
                    <p>Duration: ${test.duration} minutes</p>
                    <p>Questions: ${test.questions ? test.questions.length : 0}</p>
                    <p>Created: ${new Date(test.created_at).toLocaleDateString()}</p>
                </div>
                <div class="test-actions">
                    <button onclick="startTest('${test.id}')" class="btn-primary">Start Test</button>
                </div>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Error loading tests:', error);
    }
}

function addQuestion() {
    questionCount++;
    const questionsContainer = document.getElementById('questionsContainer');
    
    questionsContainer.innerHTML += `
        <div class="question-group" id="question${questionCount}">
            <h4>Question ${questionCount}</h4>
            <div class="form-group">
                <input type="text" placeholder="Question text" required>
            </div>
            <div class="form-group">
                <input type="text" placeholder="Option A" required>
                <input type="text" placeholder="Option B" required>
                <input type="text" placeholder="Option C">
                <input type="text" placeholder="Option D">
            </div>
            <div class="form-group">
                <label>Correct Answer:</label>
                <select required>
                    <option value="0">A</option>
                    <option value="1">B</option>
                    <option value="2">C</option>
                    <option value="3">D</option>
                </select>
            </div>
            <button type="button" class="btn-danger" onclick="removeQuestion(${questionCount})">Remove Question</button>
        </div>
    `;
}

function removeQuestion(questionId) {
    const questionElement = document.getElementById(`question${questionId}`);
    if (questionElement) {
        questionElement.remove();
    }
}

async function handleCreateTest(e) {
    e.preventDefault();
    
    if (questionCount === 0) {
        alert('Please add at least one question.');
        return;
    }
    
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    const title = document.getElementById('testTitle').value;
    const subject = document.getElementById('testSubject').value;
    const duration = document.getElementById('testDuration').value;
    
    // Collect questions
    const questions = [];
    for (let i = 1; i <= questionCount; i++) {
        const questionElement = document.getElementById(`question${i}`);
        if (!questionElement) continue;
        
        const inputs = questionElement.querySelectorAll('input');
        const select = questionElement.querySelector('select');
        
        if (inputs.length >= 3) {
            questions.push({
                question: inputs[0].value,
                options: [
                    inputs[1].value,
                    inputs[2].value,
                    inputs[3]?.value || '',
                    inputs[4]?.value || ''
                ].filter(opt => opt.trim() !== ''),
                correctAnswer: parseInt(select.value)
            });
        }
    }
    
    try {
        const { data: test, error } = await supabase
            .from('tests')
            .insert([
                {
                    title: title,
                    subject: subject,
                    duration: duration,
                    questions: questions,
                    created_by: currentUser.id
                }
            ])
            .select()
            .single();
            
        if (error) throw error;
        
        alert('Test created successfully!');
        closeCreateTestModal();
        loadTests();
        
    } catch (error) {
        console.error('Error creating test:', error);
        alert('Error creating test. Please try again.');
    }
}

function startTest(testId) {
    window.location.href = `test-taking.html?test=${testId}`;
}

function showCreateTestModal() {
    document.getElementById('createTestModal').style.display = 'block';
    questionCount = 0;
    document.getElementById('questionsContainer').innerHTML = '';
    addQuestion(); // Add first question by default
}

function closeCreateTestModal() {
    document.getElementById('createTestModal').style.display = 'none';
    document.getElementById('createTestForm').reset();
}