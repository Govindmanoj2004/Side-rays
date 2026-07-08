/**
 * Main Application Script
 * Handles form switching and interactions
 */

// Toggle between login and signup forms
function toggleForms() {
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');

    loginForm.classList.toggle('active');
    signupForm.classList.toggle('active');
}

// Handle form submissions
document.addEventListener('DOMContentLoaded', () => {
    const forms = document.querySelectorAll('.form');

    forms.forEach(form => {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            handleFormSubmit(form);
        });
    });
});

function handleFormSubmit(form) {
    // Get form data
    const formData = new FormData(form);
    const data = Object.fromEntries(formData);

    // Determine if it's login or signup
    const isLogin = form.closest('.login-form');

    if (isLogin) {
        console.log('Login attempt:', {
            email: form.querySelector('#login-email').value,
            password: form.querySelector('#login-password').value,
            rememberMe: form.querySelector('input[type="checkbox"]').checked
        });
        showNotification('Login submitted! (Demo)', 'success');
    } else {
        const password = form.querySelector('#signup-password').value;
        const confirmPassword = form.querySelector('#signup-confirm').value;

        if (password !== confirmPassword) {
            showNotification('Passwords do not match!', 'error');
            return;
        }

        console.log('Signup attempt:', {
            name: form.querySelector('#signup-name').value,
            email: form.querySelector('#signup-email').value,
            password: password
        });
        showNotification('Account created! (Demo)', 'success');
    }

    // Reset form
    form.reset();
}

/**
 * Show notification toast
 */
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;

    // Add styles if not already in CSS
    if (!document.getElementById('notification-styles')) {
        const style = document.createElement('style');
        style.id = 'notification-styles';
        style.textContent = `
            .notification {
                position: fixed;
                bottom: 30px;
                right: 30px;
                padding: 16px 24px;
                border-radius: 10px;
                font-size: 14px;
                font-weight: 500;
                z-index: 1000;
                animation: slideIn 0.3s ease-out;
                box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
            }

            .notification-success {
                background: linear-gradient(135deg, #10b981 0%, #059669 100%);
                color: white;
            }

            .notification-error {
                background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
                color: white;
            }

            .notification-info {
                background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
                color: white;
            }

            @keyframes slideIn {
                from {
                    transform: translateX(400px);
                    opacity: 0;
                }
                to {
                    transform: translateX(0);
                    opacity: 1;
                }
            }

            @keyframes slideOut {
                from {
                    transform: translateX(0);
                    opacity: 1;
                }
                to {
                    transform: translateX(400px);
                    opacity: 0;
                }
            }

            @media (max-width: 480px) {
                .notification {
                    bottom: 20px;
                    right: 20px;
                    left: 20px;
                    width: auto;
                }
            }
        `;
        document.head.appendChild(style);
    }

    document.body.appendChild(notification);

    // Auto remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 3000);
}

/**
 * Add keyboard shortcuts
 */
document.addEventListener('keydown', (e) => {
    // Press 'T' to toggle between forms
    if (e.key === 't' || e.key === 'T') {
        toggleForms();
    }

    // Press 'Escape' to clear form (optional)
    if (e.key === 'Escape') {
        const forms = document.querySelectorAll('.form');
        forms.forEach(form => form.reset());
    }
});

/**
 * Add smooth scroll behavior
 */
document.documentElement.style.scrollBehavior = 'smooth';

/**
 * Prevent form submission on Enter in password field (optional)
 * Uncomment if you want different behavior
 */
// document.addEventListener('keypress', (e) => {
//     if (e.key === 'Enter' && e.target.type === 'password') {
//         e.preventDefault();
//     }
// });
