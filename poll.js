document.addEventListener('DOMContentLoaded', function() {
    loadPolls();
    
    const createPollForm = document.getElementById('createPollForm');
    if (createPollForm) {
        createPollForm.addEventListener('submit', handleCreatePoll);
    }
});

async function loadPolls() {
    try {
        const { data: polls, error } = await supabase
            .from('polls')
            .select('*')
            .order('created_at', { ascending: false });
            
        if (error) throw error;
        
        const pollsGrid = document.getElementById('pollsGrid');
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        
        for (const poll of polls) {
            // Check if user has voted
            const { data: userVote } = await supabase
                .from('poll_votes')
                .select('*')
                .eq('poll_id', poll.id)
                .eq('user_id', currentUser.id)
                .single();
                
            const hasVoted = !!userVote;
            
            // Get vote counts
            const { data: votes, error: votesError } = await supabase
                .from('poll_votes')
                .select('*')
                .eq('poll_id', poll.id);
                
            const voteCounts = {};
            if (!votesError && votes) {
                votes.forEach(vote => {
                    voteCounts[vote.option_index] = (voteCounts[vote.option_index] || 0) + 1;
                });
            }
            
            const totalVotes = votes ? votes.length : 0;
            
            pollsGrid.innerHTML += `
                <div class="poll-card">
                    <div class="poll-header">
                        <h3>${poll.question}</h3>
                        <span class="poll-date">${new Date(poll.created_at).toLocaleDateString()}</span>
                    </div>
                    <div class="poll-options">
                        ${poll.options.map((option, index) => {
                            const voteCount = voteCounts[index] || 0;
                            const percentage = totalVotes > 0 ? ((voteCount / totalVotes) * 100).toFixed(1) : 0;
                            
                            return `
                                <div class="poll-option ${hasVoted ? 'voted' : ''}">
                                    ${!hasVoted ? `
                                        <input type="radio" name="poll_${poll.id}" value="${index}" onchange="voteOnPoll('${poll.id}', ${index})">
                                    ` : ''}
                                    <label>${option}</label>
                                    ${hasVoted ? `
                                        <div class="poll-result">
                                            <div class="poll-bar" style="width: ${percentage}%"></div>
                                            <span class="poll-percentage">${percentage}% (${voteCount} votes)</span>
                                        </div>
                                    ` : ''}
                                </div>
                            `;
                        }).join('')}
                    </div>
                    <div class="poll-footer">
                        <span>Total votes: ${totalVotes}</span>
                    </div>
                </div>
            `;
        }
        
    } catch (error) {
        console.error('Error loading polls:', error);
    }
}

async function handleCreatePoll(e) {
    e.preventDefault();
    
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    const question = document.getElementById('pollQuestion').value;
    const options = [
        document.getElementById('option1').value,
        document.getElementById('option2').value,
        document.getElementById('option3').value,
        document.getElementById('option4').value
    ].filter(opt => opt.trim() !== '');
    
    try {
        const { data: poll, error } = await supabase
            .from('polls')
            .insert([
                {
                    question: question,
                    options: options,
                    created_by: currentUser.id
                }
            ])
            .select()
            .single();
            
        if (error) throw error;
        
        alert('Poll created successfully!');
        closeCreatePollModal();
        loadPolls();
        
    } catch (error) {
        console.error('Error creating poll:', error);
        alert('Error creating poll. Please try again.');
    }
}

async function voteOnPoll(pollId, optionIndex) {
    try {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        
        const { error } = await supabase
            .from('poll_votes')
            .insert([
                {
                    poll_id: pollId,
                    user_id: currentUser.id,
                    option_index: optionIndex
                }
            ]);
            
        if (error) throw error;
        
        // Reload polls to show results
        document.getElementById('pollsGrid').innerHTML = '';
        loadPolls();
        
    } catch (error) {
        console.error('Error voting on poll:', error);
        alert('Error submitting vote. Please try again.');
    }
}

function showCreatePollModal() {
    document.getElementById('createPollModal').style.display = 'block';
}

function closeCreatePollModal() {
    document.getElementById('createPollModal').style.display = 'none';
    document.getElementById('createPollForm').reset();
}