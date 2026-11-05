const newsMenuButton = document.querySelector('.menu-toggle');
const newsNavigation = document.querySelector('.primary-nav');

newsMenuButton.addEventListener('click', () => {
  const isOpen = newsMenuButton.getAttribute('aria-expanded') === 'true';
  newsMenuButton.setAttribute('aria-expanded', String(!isOpen));
  newsNavigation.classList.toggle('open', !isOpen);
  document.body.classList.toggle('menu-open', !isOpen);
});

newsNavigation.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  newsMenuButton.setAttribute('aria-expanded', 'false');
  newsNavigation.classList.remove('open');
  document.body.classList.remove('menu-open');
}));

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && newsNavigation.classList.contains('open')) {
    newsMenuButton.click();
    newsMenuButton.focus();
  }
});

const newsRevealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('visible');
    newsRevealObserver.unobserve(entry.target);
  });
}, { threshold: 0.12 });

document.querySelectorAll('.reveal').forEach(element => newsRevealObserver.observe(element));

const topicButtons = [...document.querySelectorAll('.topic-filter')];
const storyCards = [...document.querySelectorAll('.story-card')];
const emptyMessage = document.querySelector('.filter-empty');

topicButtons.forEach(button => button.addEventListener('click', () => {
  const topic = button.dataset.topic;
  let visibleStories = 0;

  topicButtons.forEach(item => {
    const active = item === button;
    item.classList.toggle('active', active);
    item.setAttribute('aria-pressed', String(active));
  });

  storyCards.forEach(card => {
    const visible = topic === 'all' || card.dataset.topic === topic;
    card.classList.toggle('hidden', !visible);
    if (visible) visibleStories += 1;
  });

  emptyMessage.hidden = visibleStories !== 0;
}));

document.getElementById('year').textContent = new Date().getFullYear();
