// js/contact-admin.js
document.addEventListener('DOMContentLoaded', function() {
    const contactForm = document.getElementById('contactForm');
    
    if (contactForm) {
        contactForm.addEventListener('submit', handleContactSubmit);
    }
});

function handleContactSubmit(e) {
    e.preventDefault();
    
    const name = document.getElementById('name').value;
    const mobile = document.getElementById('mobile').value;
    const email = document.getElementById('email').value;
    const semester = document.getElementById('semester').value;
    const message = document.getElementById('message').value;
    
    // Format the message for WhatsApp
    const whatsappMessage = `Maharaja College BCA Office
HOD: Abhay Kumar Mishra
Admin: Anurag Singh

New Account Request:
Name: ${name}
Mobile: ${mobile}
Email: ${email}
Semester: ${semester}
Message: ${message || 'No message provided'}`;
    
    // Encode the message for URL
    const encodedMessage = encodeURIComponent(whatsappMessage);
    
    // Create WhatsApp URL
    const whatsappUrl = `https://wa.me/919835823077?text=${encodedMessage}`;
    
    // Open WhatsApp in new tab
    window.open(whatsappUrl, '_blank');
    
    // Show success message
    alert('WhatsApp will open with your request. Please send the message to complete your request.');
    
    // Reset form
    document.getElementById('contactForm').reset();
}