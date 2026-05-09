let websiteMode = true;

// Mobile menu toggle
const mobileMenuBtn = document.getElementById('mobile-menu-btn');
const mobileMenu = document.getElementById('mobile-menu');

if (mobileMenuBtn && mobileMenu) {
  mobileMenuBtn.addEventListener('click', () => {
    mobileMenu.classList.toggle('hidden');
  });

  // Close mobile menu when clicking a link
  mobileMenu.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      mobileMenu.classList.add('hidden');
    });
  });
}

// Smooth scroll for all menu links
document.querySelectorAll("#menu a").forEach((anchor) => {
  anchor.addEventListener("click", function (event) {
    const href = this.getAttribute("href");

    if (href.startsWith("mailto:")) {
      return;
    }

    if (href.startsWith("#")) {
      event.preventDefault();

      const targetId = href.substring(1);
      const targetSection = document.getElementById(targetId);

      if (targetSection) {
        window.scrollTo({
          top: targetSection.offsetTop - 80,
          behavior: "smooth",
        });
      }
    }
  });
});

// Header scroll behavior
let lastScrollY = window.pageYOffset;
const header = document.getElementById('menu');

window.addEventListener('scroll', () => {
  const currentScrollY = window.pageYOffset;
  
  if (currentScrollY > lastScrollY && currentScrollY > 100) {
    header.classList.add('hide-header');
  } else {
    header.classList.remove('hide-header');
  }
  
  lastScrollY = currentScrollY;
});

// Dark mode toggle
const themeToggleBtn = document.getElementById('theme-toggle');
const htmlElement = document.documentElement;

// Check for saved theme preference or default to light mode
const currentTheme = localStorage.getItem('theme') || 'light';
if (currentTheme === 'dark') {
  htmlElement.classList.add('dark');
}

// Toggle function
function toggleTheme() {
  htmlElement.classList.toggle('dark');
  
  // Save preference
  const theme = htmlElement.classList.contains('dark') ? 'dark' : 'light';
  localStorage.setItem('theme', theme);
}

// Add event listener
if (themeToggleBtn) {
  themeToggleBtn.addEventListener('click', toggleTheme);
}

// Project scroll animations
const projectObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      projectObserver.unobserve(entry.target);
    }
  });
}, {
  threshold: 0.2,
  rootMargin: '0px 0px -50px 0px'
});

// Observe all project items
document.querySelectorAll('.project-item').forEach(item => {
  projectObserver.observe(item);
});