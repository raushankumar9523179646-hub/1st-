import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { getPersonalizedFeed } from '../api/feedApi.js';
import { getPublicFeed } from '../api/postApi.js';
import { getActiveStories } from '../api/storyApi.js';
import StoryViewer from '../components/stories/StoryViewer.jsx';
import useAuth from '../hooks/useAuth.js';
import { extractErrorMessage } from '../utils/helpers.js';

const PAGE_SIZE = 12;
/** Max cards in New on Nobelo rail (6 visible; rest via horizontal scroll). */
const NEW_ON_NOBELO_RAIL_CAP = 14;

// Curated editorial fallbacks so the layout is fully populated on first paint,
// before (or if) live posts resolve. These are never rendered over real posts.
const FALLBACK_STORIES = [
  {
    _id: 'editorial-top',
    title: 'The Silent Architect',
    excerpt:
      'A midnight stroll through a city of memory. Every doorway hums with the weight of someone else’s life.',
    author: 'Mira Hale',
    minutes: 7,
    image:
      'https://images.unsplash.com/photo-1496564203457-11bb12075d90?auto=format&fit=crop&w=1600&q=80',
    chip: 'Top Story',
  },
  {
    _id: 'editorial-1',
    title: 'Letters Nobody Read',
    author: 'J. Okafor',
    minutes: 4,
    image:
      'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=900&q=80',
  },
  {
    _id: 'editorial-2',
    title: 'A Harbor Made of Glass',
    author: 'Noa Ramirez',
    minutes: 6,
    image:
      'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=900&q=80',
  },
  {
    _id: 'editorial-3',
    title: 'Static on a Quiet Line',
    author: 'Kenji Aoki',
    minutes: 5,
    image:
      'https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?auto=format&fit=crop&w=900&q=80',
  },
  {
    _id: 'editorial-4',
    title: 'Notes From the Low Tide',
    author: 'Priya Venn',
    minutes: 3,
    image:
      'https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=900&q=80',
  },
  {
    _id: 'editorial-5',
    title: 'The Last Train to Winter',
    author: 'C. Marlow',
    minutes: 8,
    image:
      'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=900&q=80',
  },
  {
    _id: 'editorial-6',
    title: 'Paper Boats in the Storm',
    author: 'Lina Vance',
    minutes: 5,
    image:
      'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=900&q=80',
  },
  {
    _id: 'editorial-7',
    title: 'Echo Chamber Lullaby',
    author: 'Aris Thorne',
    minutes: 6,
    image:
      'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=900&q=80',
  },
  {
    _id: 'editorial-8',
    title: 'Maps Drawn in Smoke',
    author: 'Sora Kim',
    minutes: 4,
    image:
      'https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=900&q=80',
  },
  {
    _id: 'editorial-9',
    title: 'Violet Hour Dispatch',
    author: 'M. Reyes',
    minutes: 7,
    image:
      'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80',
  },
  {
    _id: 'editorial-10',
    title: 'The Inventory of Lost Rooms',
    author: 'Elena Vašek',
    minutes: 5,
    image:
      'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=900&q=80',
  },
  {
    _id: 'editorial-11',
    title: 'Signal Fire, Slow Coast',
    author: 'Jordan Okafor',
    minutes: 9,
    image:
      'https://images.unsplash.com/photo-1433086966358-54859d0ed716?auto=format&fit=crop&w=900&q=80',
  },
  {
    _id: 'editorial-12',
    title: 'Brass Key, Iron Sky',
    author: 'Priya Venn',
    minutes: 6,
    image:
      'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=900&q=80',
  },
  {
    _id: 'editorial-13',
    title: 'Wintering in the Archive',
    author: 'Kenji Aoki',
    minutes: 8,
    image:
      'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?auto=format&fit=crop&w=900&q=80',
  },
  {
    _id: 'editorial-14',
    title: 'Neon and Neutral Ground',
    author: 'Noa Ramirez',
    minutes: 4,
    image:
      'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=900&q=80',
  },
];

/** Editorial chart: top stories trending in India (placeholder until regional API exists). */
const TOP_10_INDIA_STORIES = [
  { id: 'in-1', rank: 1, title: 'Monsoon Letters from Kochi', author: 'Ananya Iyer', minutes: 9, image: 'https://images.unsplash.com/photo-1566836617275-9c43cd82e348?auto=format&fit=crop&w=600&q=80' },
  { id: 'in-2', rank: 2, title: 'The Blue Line at Chandni Chowk', author: 'Rahul Mehta', minutes: 7, image: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=600&q=80' },
  { id: 'in-3', rank: 3, title: 'Salt and Starlight, Gujarat Coast', author: 'Priya Shah', minutes: 11, image: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=600&q=80' },
  { id: 'in-4', rank: 4, title: 'Paper Lanterns over Shillong', author: 'K. Lyngdoh', minutes: 6, image: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=600&q=80' },
  { id: 'in-5', rank: 5, title: 'Dosa Cart Prophecies', author: 'Vikram Krishnan', minutes: 5, image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80' },
  { id: 'in-6', rank: 6, title: 'Heritage Hues of Jaipur Walls', author: 'Meera Rathore', minutes: 8, image: 'https://images.unsplash.com/photo-1477587459293-82212cd94ff1?auto=format&fit=crop&w=600&q=80' },
  { id: 'in-7', rank: 7, title: 'Midnight Auto in Bengaluru', author: 'S. Nair', minutes: 4, image: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af3?auto=format&fit=crop&w=600&q=80' },
  { id: 'in-8', rank: 8, title: 'The Ghats Remember', author: 'Devika Sen', minutes: 10, image: 'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=600&q=80' },
  { id: 'in-9', rank: 9, title: 'Chai, Chess, and Old Pune', author: 'Amit Patil', minutes: 6, image: 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=600&q=80' },
  { id: 'in-10', rank: 10, title: 'Sunderbans Tide Table', author: 'R. Bose', minutes: 12, image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80' },
];

const CONTINUE_READING = [
  {
    id: 'cr1',
    title: 'Echoes of the Void',
    author: 'Elias Thorne',
    progress: 65,
    image: 'https://images.unsplash.com/photo-1478760329108-5c3ed9d495a0?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'cr2',
    title: 'The Clockwork Heart',
    author: 'Sora Kim',
    progress: 30,
    image: 'https://images.unsplash.com/photo-1501139083538-0139583c060f?auto=format&fit=crop&w=600&q=80',
  }
];

const RAIL_TRENDING_ITEMS = [
  { rank: '01', title: 'The Midnight Letters', type: 'Short Story', views: '12.4k' },
  { rank: '02', title: 'Urban Shayari Vol. 3', type: 'Poetry', views: '9.1k' },
  { rank: '03', title: 'Chronicles of Kali', type: 'Novel · Ep. 7', views: '8.8k' },
  { rank: '04', title: 'True Crime Stories', type: 'Podcast', views: '7.2k' },
  { rank: '05', title: 'The Glass Reel', type: 'Visual Story', views: '6.5k' },
];

const RAIL_GENRE_TAGS = ['#Fantasy', '#Romance', '#Thriller', '#Horror', '#Poetry', '#Sci-Fi', '#Mythology', '#Drama', '#Dark', '#Humor', '#Shayari', '#Micro'];

/** Shape a raw post (from either feed endpoint) into an editorial card model. */
const shapePost = (post) => {
  if (!post) return null;
  const author = post.authorId && typeof post.authorId === 'object'
    ? post.authorId
    : null;
  const name = author?.name || 'Anonymous';
  const image = post.mediaUrl && String(post.mediaUrl).trim().length > 0
    ? post.mediaUrl
    : null;
  const content = (post.content || '').trim();
  const title = content.split('\n')[0].slice(0, 80) || 'Untitled entry';
  const excerpt = content.length > 160 ? `${content.slice(0, 160).trim()}…` : content;
  const minutes = Math.max(2, Math.min(12, Math.round(content.length / 240) || 3));
  return { _id: post._id, title, excerpt, author: name, minutes, image, authorId: author?._id };
};

export default function Home() {
  const { isAuthenticated, user, login, signup } = useAuth();

  const [livePosts, setLivePosts] = useState([]);
  const [stories, setStories] = useState([]);
  const [activeStoryIndex, setActiveStoryIndex] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [audienceOpen, setAudienceOpen] = useState(false);
  const [storiesDropdownOpen, setStoriesDropdownOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [authorsOpen, setAuthorsOpen] = useState(false);
  const [creatorsOpen, setCreatorsOpen] = useState(false);
  const [premiumOpen, setPremiumOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedAudience, setSelectedAudience] = useState('All');

  const newOnNobeloScrollRef = useRef(null);
  const [newOnHasOverflow, setNewOnHasOverflow] = useState(false);
  const [newOnCanScrollRight, setNewOnCanScrollRight] = useState(false);
  const headerStickyRef = useRef(null);

  /* Fixed header stack: keep main / rails aligned when nav height changes (wrap, safe area). */
  useEffect(() => {
    const header = headerStickyRef.current;
    if (!header) return;

    const syncHeaderHeight = () => {
      document.documentElement.style.setProperty(
        '--noir-header-stack-h',
        `${header.offsetHeight}px`,
      );
    };

    syncHeaderHeight();
    const ro = new ResizeObserver(syncHeaderHeight);
    ro.observe(header);
    window.addEventListener('resize', syncHeaderHeight);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', syncHeaderHeight);
      document.documentElement.style.removeProperty('--noir-header-stack-h');
    };
  }, []);

  // Auth modal
  const [authModal, setAuthModal] = useState(null); // null | 'login' | 'signup'
  const [authTab, setAuthTab] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  /** Left rail: which panel modal is open (null = closed). */
  const [railPanelOpen, setRailPanelOpen] = useState(null);

  useEffect(() => {
    if (!railPanelOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setRailPanelOpen(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [railPanelOpen]);

  // Vanilla JS: ambient bubbles / symbol particles + magnetic CTA buttons (no cursor pull on particles)
  useEffect(() => {
    if (!authModal) return;

    /* ── 1. Bubble container ── */
    const container = document.createElement('div');
    container.className = 'auth-bubbles';
    container.setAttribute('aria-hidden', 'true');
    document.body.appendChild(container);

    const spawnTimers = [];

    /* plain bubbles */
    function spawnBubble() {
      const size  = Math.round(8  + Math.random() * 44);
      const left  = Math.round(Math.random() * 96);
      const dur   = (5.5 + Math.random() * 7).toFixed(2);
      const delay = (Math.random() * 4).toFixed(2);
      const el = document.createElement('span');
      el.className = 'auth-bubble';
      el.style.cssText = `width:${size}px;height:${size}px;left:${left}%;animation-duration:${dur}s;animation-delay:${delay}s;`;
      container.appendChild(el);
      const lifetime = (parseFloat(dur) + parseFloat(delay) + 0.5) * 1000;
      const t = setTimeout(() => { el.remove(); spawnBubble(); }, lifetime);
      spawnTimers.push(t);
    }
    for (let i = 0; i < 18; i++) spawnBubble();

    /* ── Themed icon particles (stories · podcasts · poetry) ── */
    const THEME_SVGS = [
      /* open book */
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" width="100%" height="100%"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`,
      /* microphone */
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" width="100%" height="100%"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>`,
      /* feather / pen – poetry */
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" width="100%" height="100%"><path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/><line x1="16" y1="8" x2="2" y2="22"/><line x1="17.5" y1="15" x2="9" y2="15"/></svg>`,
      /* headphones – podcast */
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" width="100%" height="100%"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3z"/><path d="M3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>`,
      /* music note */
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" width="100%" height="100%"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`,
      /* film / story reel */
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" width="100%" height="100%"><rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="2" y1="7" x2="7" y2="7"/><line x1="2" y1="17" x2="7" y2="17"/><line x1="17" y1="17" x2="22" y2="17"/><line x1="17" y1="7" x2="22" y2="7"/></svg>`,
      /* quote mark – poetry / stories */
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" width="100%" height="100%"><path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/></svg>`,
    ];

    function spawnSymbol() {
      const svg   = THEME_SVGS[Math.floor(Math.random() * THEME_SVGS.length)];
      const size  = Math.round(14 + Math.random() * 22);   // 14–36 px
      const left  = Math.round(Math.random() * 94);
      const dur   = (7 + Math.random() * 9).toFixed(2);    // slower than bubbles
      const delay = (Math.random() * 5).toFixed(2);
      const el    = document.createElement('div');
      el.className  = 'auth-symbol-particle';
      el.innerHTML  = svg;
      el.style.cssText = `width:${size}px;height:${size}px;left:${left}%;animation-duration:${dur}s;animation-delay:${delay}s;`;
      container.appendChild(el);
      const lifetime = (parseFloat(dur) + parseFloat(delay) + 0.5) * 1000;
      const t = setTimeout(() => { el.remove(); spawnSymbol(); }, lifetime);
      spawnTimers.push(t);
    }
    for (let i = 0; i < 10; i++) spawnSymbol();

    /* ── 2. Magnetic controls — one document listener; re-query .auth-magnetic each move (tab / signup fields). */
    const magnetCleanups = [];
    const setupTimer = setTimeout(() => {
      const onDocMove = (e) => {
        document.querySelectorAll('.auth-glass .auth-magnetic').forEach((btn) => {
          const r = btn.getBoundingClientRect();
          if (!r.width && !r.height) return;
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;
          const dx = e.clientX - cx;
          const dy = e.clientY - cy;
          const dist = Math.hypot(dx, dy);
          const radius = Math.max(r.width, r.height) * 0.62;
          if (dist < radius) {
            const s = 1 - dist / radius;
            const pull = 0.2;
            const glow = 0.12 + s * 0.1;
            btn.style.transform = `translate(${dx * s * pull}px,${dy * s * pull}px) scale(${1 + s * 0.02})`;
            btn.style.boxShadow = `0 ${(3 + s * 4).toFixed(0)}px ${(8 + s * 10).toFixed(0)}px rgba(220,20,60,${glow.toFixed(2)})`;
            btn.style.transition = 'transform 100ms ease-out,box-shadow 100ms ease-out';
          } else {
            btn.style.transform = '';
            btn.style.boxShadow = '';
            btn.style.transition = 'transform 520ms cubic-bezier(0.23,1,0.32,1),box-shadow 520ms ease';
          }
        });
      };
      document.addEventListener('mousemove', onDocMove);
      magnetCleanups.push(() => document.removeEventListener('mousemove', onDocMove));
    }, 80);

    return () => {
      spawnTimers.forEach(clearTimeout);
      clearTimeout(setupTimer);
      magnetCleanups.forEach((fn) => fn());
      document.querySelectorAll('.auth-glass .auth-magnetic').forEach((el) => {
        el.style.transform = '';
        el.style.boxShadow = '';
        el.style.transition = '';
      });
      container.remove();
    };
  }, [authModal]);

  const openAuth = (mode) => {
    setAuthModal(mode);
    setAuthTab(mode);
    setAuthError('');
    setAuthNotice('');
    setAuthForm({ name: '', email: '', password: '' });
    setShowPassword(false);
  };
  const closeAuth = () => {
    setAuthModal(null);
    setAuthError('');
    setAuthNotice('');
    setAuthLoading(false);
  };
  const switchAuth = (mode) => {
    setAuthTab(mode);
    setAuthError('');
    setAuthNotice('');
    setAuthForm({ name: '', email: '', password: '' });
    setShowPassword(false);
  };
  const handleAuthInput = (e) => setAuthForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    if (!authForm.email || !authForm.password) { setAuthError('Please fill in all fields.'); return; }
    if (authTab === 'signup' && !authForm.name) { setAuthError('Please enter your name.'); return; }
    setAuthLoading(true);
    try {
      if (authTab === 'signup') {
        await signup({
          name: authForm.name.trim(),
          email: authForm.email.trim(),
          password: authForm.password,
        });
        setAuthTab('login');
        setAuthForm((prev) => ({ ...prev, password: '' }));
        setAuthNotice('Account created. Sign in with your password.');
      } else {
        await login({
          email: authForm.email.trim(),
          password: authForm.password,
        });
        closeAuth();
      }
    } catch (requestError) {
      setAuthError(extractErrorMessage(requestError, 'Something went wrong. Please try again.'));
    } finally {
      setAuthLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        if (isAuthenticated) {
          const response = await getPersonalizedFeed(null, PAGE_SIZE);
          if (cancelled) return;
          setLivePosts(response?.data?.timelineCursor || []);
          setStories(response?.data?.storiesCursor || []);
        } else {
          const [postsResponse, storiesResponse] = await Promise.all([
            getPublicFeed(1, PAGE_SIZE),
            getActiveStories(),
          ]);
          if (cancelled) return;
          setLivePosts(postsResponse?.data || []);
          setStories(storiesResponse?.data || []);
        }
      } catch (requestError) {
        if (cancelled) return;
        console.error('Home feed load failed:', requestError);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const topStory = useMemo(() => {
    const shaped = livePosts.map(shapePost).filter(Boolean);
    return shaped[0]
      ? { ...shaped[0], chip: 'Top Story', image: shaped[0].image || FALLBACK_STORIES[0].image }
      : FALLBACK_STORIES[0];
  }, [livePosts]);

  const newOnNobeloItems = useMemo(() => {
    const shaped = livePosts.map(shapePost).filter(Boolean);
    const afterTop = shaped.length > 1 ? shaped.slice(1) : [];
    const fromApi = afterTop.slice(0, NEW_ON_NOBELO_RAIL_CAP);
    if (fromApi.length >= 4) return fromApi;
    const fallbackCards = FALLBACK_STORIES.slice(1).map((s) => ({
      _id: s._id,
      title: s.title,
      excerpt: s.excerpt || '',
      author: s.author,
      minutes: s.minutes,
      image: s.image,
    }));
    const merged = [...fromApi];
    for (const row of fallbackCards) {
      if (merged.length >= NEW_ON_NOBELO_RAIL_CAP) break;
      if (!merged.some((m) => String(m._id) === String(row._id))) merged.push(row);
    }
    return merged.slice(0, NEW_ON_NOBELO_RAIL_CAP);
  }, [livePosts]);

  const updateNewOnRailScroll = useCallback(() => {
    const el = newOnNobeloScrollRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    const overflow = scrollWidth > clientWidth + 1;
    setNewOnHasOverflow(overflow);
    setNewOnCanScrollRight(overflow && scrollLeft < scrollWidth - clientWidth - 2);
  }, []);

  useEffect(() => {
    updateNewOnRailScroll();
    const el = newOnNobeloScrollRef.current;
    if (!el) return undefined;
    el.addEventListener('scroll', updateNewOnRailScroll, { passive: true });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateNewOnRailScroll) : null;
    ro?.observe(el);
    window.addEventListener('resize', updateNewOnRailScroll);
    return () => {
      el.removeEventListener('scroll', updateNewOnRailScroll);
      ro?.disconnect();
      window.removeEventListener('resize', updateNewOnRailScroll);
    };
  }, [newOnNobeloItems, updateNewOnRailScroll]);

  const scrollNewOnRailNext = useCallback(() => {
    const el = newOnNobeloScrollRef.current;
    if (!el) return;
    const step = Math.max(Math.round(el.clientWidth * 0.72), 260);
    el.scrollBy({ left: step, behavior: 'smooth' });
  }, []);

  const scrollTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const topStoryHref = topStory?._id && !String(topStory._id).startsWith('editorial-')
    ? `/p/${topStory._id}`
    : '/discover';

  /* ─────────────────────────────────────────────────────────────────
     Stable random background icon scatter (runs once on mount)
  ───────────────────────────────────────────────────────────────── */
  const bgIconData = useMemo(() => {
    const ICONS = [
      /* ── Writing ── */
      {
        label: 'Short Stories',
        path: (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
            <polyline points="10 9 9 9 8 9"/>
          </svg>
        ),
      },
      {
        label: 'Novels / Series',
        path: (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
            <line x1="9" y1="7" x2="15" y2="7"/>
            <line x1="9" y1="11" x2="15" y2="11"/>
          </svg>
        ),
      },
      {
        label: 'Micro Stories',
        path: (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            <line x1="9" y1="9" x2="15" y2="9"/>
            <line x1="9" y1="13" x2="13" y2="13"/>
          </svg>
        ),
      },
      {
        label: 'Quotes / Shayari',
        path: (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/>
            <path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/>
          </svg>
        ),
      },
      {
        label: 'Scripts',
        path: (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"/>
            <line x1="7" y1="2" x2="7" y2="22"/>
            <line x1="2" y1="7" x2="7" y2="7"/>
            <line x1="2" y1="12" x2="22" y2="12"/>
            <line x1="2" y1="17" x2="7" y2="17"/>
            <path d="M17 2l-3 5h6l-3-5z"/>
          </svg>
        ),
      },
      /* ── Audio ── */
      {
        label: 'Podcast Episodes',
        path: (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
            <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
            <line x1="12" y1="19" x2="12" y2="23"/>
            <line x1="8" y1="23" x2="16" y2="23"/>
          </svg>
        ),
      },
      {
        label: 'Audio Storytelling',
        path: (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 18v-6a9 9 0 0 1 18 0v6"/>
            <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3z"/>
            <path d="M3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>
          </svg>
        ),
      },
      {
        label: 'Poetry Recitations',
        path: (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 18V5l12-2v13"/>
            <circle cx="6" cy="18" r="3"/>
            <circle cx="18" cy="16" r="3"/>
          </svg>
        ),
      },
      {
        label: 'Audiobooks',
        path: (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
            <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
            <path d="M17 6v6l2-2-2-2v0" />
          </svg>
        ),
      },
      /* ── Visual ── */
      {
        label: 'Short Videos / Reels',
        path: (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <rect x="5" y="2" width="14" height="20" rx="2" ry="2"/>
            <line x1="12" y1="18" x2="12.01" y2="18"/>
            <polygon points="10 9 15 12 10 15 10 9"/>
          </svg>
        ),
      },
      {
        label: 'Story Animations',
        path: (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
          </svg>
        ),
      },
      {
        label: 'Illustrated Stories',
        path: (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="8" height="8" rx="1"/>
            <rect x="13" y="3" width="8" height="8" rx="1"/>
            <rect x="3" y="13" width="8" height="8" rx="1"/>
            <path d="M13 17.5h8M17 13v9"/>
          </svg>
        ),
      },
      {
        label: 'Slide Storytelling',
        path: (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="3" width="20" height="14" rx="2" ry="2"/>
            <line x1="8" y1="21" x2="16" y2="21"/>
            <line x1="12" y1="17" x2="12" y2="21"/>
            <line x1="7" y1="8" x2="17" y2="8"/>
            <line x1="7" y1="12" x2="13" y2="12"/>
          </svg>
        ),
      },
      /* ── Extra texture icons ── */
      {
        label: 'Feather / Pen',
        path: (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/>
            <line x1="16" y1="8" x2="2" y2="22"/>
            <line x1="17.5" y1="15" x2="9" y2="15"/>
          </svg>
        ),
      },
      {
        label: 'Radio Waves',
        path: (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="2"/>
            <path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14"/>
          </svg>
        ),
      },
    ];

    const items = [];
    const COUNT = 40;
    for (let i = 0; i < COUNT; i++) {
      /* True random scatter on each page load (no grid) */
      const x    = 1.5 + Math.random() * 97;
      const y    = 1.5 + Math.random() * 97;
      const icon = ICONS[Math.floor(Math.random() * ICONS.length)];

      const size     = 52 + Math.random() * 60;   /* 52–112 px */
      const opacity  = 0.38 + Math.random() * 0.28;   /* 0.38–0.66, softer than max-strength */
      const rotation = Math.random() * 50 - 25;   /* -25°…+25° */
      const delay    = Math.random() * 20;
      const duration = 20 + Math.random() * 40;
      items.push({ id: i, icon, x, y, size, opacity, rotation, delay, duration });
    }
    return items;
  }, []);

  return (
    <div className="noir-home">
      {/* ── Scattered content-category background icons ── */}
      <div className="bg-story-layer" aria-hidden="true">
        {bgIconData.map(({ id, icon, x, y, size, opacity, rotation, delay, duration }) => (
          <div
            key={id}
            className="bg-story-icon"
            style={{
              left:               `${x}%`,
              top:                `${y}%`,
              width:              `${size}px`,
              height:             `${size}px`,
              opacity,
              transform:          `translate(-50%, -50%) rotate(${rotation}deg)`,
              animationDelay:     `${delay}s`,
              animationDuration:  `${duration}s`,
            }}
          >
            {icon.path}
          </div>
        ))}
      </div>

      {/* Single sticky stack: avoids strip overlapping a multi-line nav on narrow screens */}
      <header className="noir-header-sticky" ref={headerStickyRef}>
      <nav className="noir-nav" aria-label="Primary">
        <div className="noir-nav-group-left">
          <div className="noir-menu-wrapper">
            <button 
              type="button" 
              className={`noir-menu-btn ${menuOpen ? 'is-active' : ''}`} 
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Toggle menu"
              aria-expanded={menuOpen}
            >
              <div className="noir-menu-line" />
              <div className="noir-menu-line" />
              <div className="noir-menu-line" />
            </button>
            
            {menuOpen && (
              <div className="noir-dropdown">
                <div className="noir-dropdown-inner">
                  <Link to="/profile" className="noir-dropdown-item" onClick={() => setMenuOpen(false)}>
                    Profile
                  </Link>
                  <Link to="/my-stories" className="noir-dropdown-item" onClick={() => setMenuOpen(false)}>
                    My Stories
                  </Link>
                  <Link to="/create" className="noir-dropdown-item" onClick={() => setMenuOpen(false)}>
                    Create Story
                  </Link>
                  <Link to="/notifications" className="noir-dropdown-item" onClick={() => setMenuOpen(false)}>
                    Notifications
                  </Link>
                  <Link to="/settings" className="noir-dropdown-item" onClick={() => setMenuOpen(false)}>
                    Settings
                  </Link>
                  <div className="noir-dropdown-divider" />
                  <button 
                    type="button" 
                    className="noir-dropdown-item noir-logout-btn" 
                    onClick={() => {
                      setMenuOpen(false);
                    }}
                  >
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
          <div className="noir-logo-stack">
            <span className="noir-logo-text">NOBELO</span>
            <span className="noir-logo-tagline">
              Where <em>Stories</em> Come Alive
            </span>
          </div>

          <div className="noir-audience-wrapper">
            <button 
              type="button" 
              className={`noir-audience-btn ${audienceOpen ? 'is-active' : ''}`}
              onClick={() => setAudienceOpen(!audienceOpen)}
              aria-label="Select Audience"
            >
              <span>
                {selectedAudience === 'All' ? (
                  <><span className="noir-audience-emoji">🌐</span> All</>
                ) : selectedAudience === 'Kids' ? (
                  <><span className="noir-audience-emoji">👶</span> Kids</>
                ) : (
                  <><span className="noir-audience-emoji">🧑</span> Adults</>
                )}
              </span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="noir-chevron-svg">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
            
            {audienceOpen && (
              <div className="noir-audience-dropdown">
                <div className="noir-dropdown-inner">
                  <button 
                    type="button" 
                    className={`noir-dropdown-item ${selectedAudience === 'Kids' ? 'is-selected' : ''}`}
                    onClick={() => { setSelectedAudience('Kids'); setAudienceOpen(false); }}
                  >
                    <span className="noir-audience-emoji">👶</span> Kids
                  </button>
                  <button 
                    type="button" 
                    className={`noir-dropdown-item ${selectedAudience === 'Adults' ? 'is-selected' : ''}`}
                    onClick={() => { setSelectedAudience('Adults'); setAudienceOpen(false); }}
                  >
                    <span className="noir-audience-emoji">🧑</span> Adults
                  </button>
                  <button 
                    type="button" 
                    className={`noir-dropdown-item ${selectedAudience === 'All' ? 'is-selected' : ''}`}
                    onClick={() => { setSelectedAudience('All'); setAudienceOpen(false); }}
                  >
                    <span className="noir-audience-emoji">🌐</span> All
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="noir-nav-links">
            <NavLink to="/profile" className="noir-nav-link">Profile</NavLink>
          </div>
        </div>

        <div className="noir-nav-group-center">
          <div className="noir-search-wrapper">
            <svg 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2.5" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              className="noir-search-icon-inline"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input 
              type="text" 
              className="noir-search-input" 
              placeholder="Search stories, authors, and genres..." 
              aria-label="Search"
            />
          </div>
          <div className="noir-search-actions">
            <button type="button" className="noir-search-action-btn" aria-label="Filter stories">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="noir-search-action-svg">
                <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
              </svg>
              <span>Filter</span>
            </button>
            <button type="button" className="noir-search-action-btn" aria-label="Sort stories">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="noir-search-action-svg">
                <polyline points="22 7 12 17 2 7" />
              </svg>
              <span>Sort</span>
            </button>
          </div>
        </div>

        <div className="noir-nav-group-right">
          <NavLink to="/notifications" className="noir-nav-link noir-nav-icon-link" aria-label="Notifications">
            <svg 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              className="noir-bell-svg"
            >
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
          </NavLink>
          <button type="button" className="noir-btn-lang" aria-label="Select Language">
            <svg 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              className="noir-lang-svg"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="2" y1="12" x2="22" y2="12" />
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
            <span>EN</span>
          </button>
          
          <div className="noir-nav-actions">
            {!isAuthenticated && (
              <>
                <button type="button" className="noir-btn noir-btn-ghost" onClick={() => openAuth('login')}>Log in</button>
                <button type="button" className="noir-btn noir-btn-primary" onClick={() => openAuth('signup')}>Sign up</button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Dark colored section below header */}
      <section className="noir-dark-strip">
        <div className="noir-dark-strip-inner">
          <div className="noir-strip-dropdown-wrapper">
            <button
              type="button"
              className={`noir-strip-btn ${storiesDropdownOpen ? 'is-active' : ''}`}
              onClick={() => setStoriesDropdownOpen(!storiesDropdownOpen)}
            >
              Stories
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="noir-chevron-svg">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
            {storiesDropdownOpen && (
              <div className="noir-strip-dropdown">
                <div className="noir-dropdown-inner">
                  <Link to="/discover" className="noir-dropdown-item" onClick={() => setStoriesDropdownOpen(false)}>
                    Latest Stories
                  </Link>
                  <Link to="/trending" className="noir-dropdown-item" onClick={() => setStoriesDropdownOpen(false)}>
                    Trending Now
                  </Link>
                  <Link to="/popular" className="noir-dropdown-item" onClick={() => setStoriesDropdownOpen(false)}>
                    Most Popular
                  </Link>
                  <Link to="/picks" className="noir-dropdown-item" onClick={() => setStoriesDropdownOpen(false)}>
                    Editor's Picks
                  </Link>
                </div>
              </div>
            )}
          </div>

          <div className="noir-strip-links">
            <div className="noir-strip-dropdown-wrapper">
              <button 
                type="button" 
                className={`noir-strip-btn ${categoriesOpen ? 'is-active' : ''}`}
                onClick={() => setCategoriesOpen(!categoriesOpen)}
              >
                Categories
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="noir-chevron-svg">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>
              {categoriesOpen && (
                <div className="noir-strip-dropdown">
                  <div className="noir-dropdown-inner">
                    <Link to="/category/fiction" className="noir-dropdown-item" onClick={() => setCategoriesOpen(false)}>Fiction</Link>
                    <Link to="/category/poetry" className="noir-dropdown-item" onClick={() => setCategoriesOpen(false)}>Poetry</Link>
                    <Link to="/category/essays" className="noir-dropdown-item" onClick={() => setCategoriesOpen(false)}>Essays</Link>
                    <Link to="/category/thriller" className="noir-dropdown-item" onClick={() => setCategoriesOpen(false)}>Thriller</Link>
                  </div>
                </div>
              )}
            </div>

            <div className="noir-strip-dropdown-wrapper">
              <button 
                type="button" 
                className={`noir-strip-btn ${authorsOpen ? 'is-active' : ''}`}
                onClick={() => setAuthorsOpen(!authorsOpen)}
              >
                Authors
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="noir-chevron-svg">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>
              {authorsOpen && (
                <div className="noir-strip-dropdown">
                  <div className="noir-dropdown-inner">
                    <Link to="/authors/featured" className="noir-dropdown-item" onClick={() => setAuthorsOpen(false)}>Featured Authors</Link>
                    <Link to="/authors/rising" className="noir-dropdown-item" onClick={() => setAuthorsOpen(false)}>Rising Stars</Link>
                    <Link to="/authors/top" className="noir-dropdown-item" onClick={() => setAuthorsOpen(false)}>Top Rated</Link>
                  </div>
                </div>
              )}
            </div>

            <div className="noir-strip-dropdown-wrapper">
              <button 
                type="button" 
                className={`noir-strip-btn ${creatorsOpen ? 'is-active' : ''}`}
                onClick={() => setCreatorsOpen(!creatorsOpen)}
              >
                Creators
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="noir-chevron-svg">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>
              {creatorsOpen && (
                <div className="noir-strip-dropdown">
                  <div className="noir-dropdown-inner">
                    <Link to="/creators/podcasters" className="noir-dropdown-item" onClick={() => setCreatorsOpen(false)}>Podcasters</Link>
                    <Link to="/creators/artists" className="noir-dropdown-item" onClick={() => setCreatorsOpen(false)}>Artists</Link>
                    <Link to="/creators/partners" className="noir-dropdown-item" onClick={() => setCreatorsOpen(false)}>Partners</Link>
                  </div>
                </div>
              )}
            </div>

            <div className="noir-strip-dropdown-wrapper">
              <button 
                type="button" 
                className={`noir-strip-btn noir-btn-premium ${premiumOpen ? 'is-active' : ''}`}
                onClick={() => setPremiumOpen(!premiumOpen)}
              >
                <svg 
                  viewBox="0 0 24 24" 
                  fill="none" 
                  stroke="currentColor" 
                  strokeWidth="2" 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  className="noir-premium-logo"
                >
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
                Premium Stories
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="noir-chevron-svg">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>
              {premiumOpen && (
                <div className="noir-strip-dropdown">
                  <div className="noir-dropdown-inner">
                    <Link to="/premium/exclusive" className="noir-dropdown-item" onClick={() => setPremiumOpen(false)}>Exclusive Series</Link>
                    <Link to="/premium/originals" className="noir-dropdown-item" onClick={() => setPremiumOpen(false)}>Noir Originals</Link>
                    <Link to="/premium/early-access" className="noir-dropdown-item" onClick={() => setPremiumOpen(false)}>Early Access</Link>
                    <div className="noir-dropdown-divider" />
                    <Link to="/subscribe" className="noir-dropdown-item" style={{color: '#D4AF37'}} onClick={() => setPremiumOpen(false)}>Upgrade to Pro</Link>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="noir-strip-dropdown-wrapper">
            <button 
              type="button" 
              className={`noir-strip-btn noir-strip-btn-primary ${uploadOpen ? 'is-active' : ''}`}
              onClick={() => setUploadOpen(!uploadOpen)}
            >
              Upload
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="noir-chevron-svg">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
            {uploadOpen && (
              <div className="noir-strip-dropdown" style={{ left: 'auto', right: 0 }}>
                <div className="noir-dropdown-inner">
                  <Link to="/create" className="noir-dropdown-item" onClick={() => setUploadOpen(false)}>New Story</Link>
                  <Link to="/create/podcast" className="noir-dropdown-item" onClick={() => setUploadOpen(false)}>New Podcast</Link>
                  <Link to="/create/poetry" className="noir-dropdown-item" onClick={() => setUploadOpen(false)}>New Poetry</Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
      </header>

      <main className="noir-main">
        {/* Gutter spacers: reserve width so center feed aligns with fixed sidebars (desktop) */}
        <div className="noir-rail-spacer" aria-hidden="true" />

        <div className="noir-feed-area">

        {/* Top Story cinematic card */}
        <section id="top-story" className="noir-top-story" aria-label="Top story">
          <article
            className="noir-top-card"
            style={topStory?.image ? { backgroundImage: `linear-gradient(180deg, rgba(19,19,19,0.12) 0%, rgba(19,19,19,0.55) 45%, rgba(19,19,19,0.92) 100%), url(${topStory.image})` } : undefined}
          >
            <div className="noir-top-chip">Top Story</div>
            <div className="noir-top-copy">
              <h2 className="noir-top-title">{topStory?.title || 'Untitled'}</h2>
              <p className="noir-top-excerpt">
                {topStory?.excerpt ||
                  'A midnight stroll through a city of memory. Every doorway hums with the weight of someone else’s life.'}
              </p>
              <div className="noir-top-meta">
                <span>{topStory?.author || 'Unknown'}</span>
                <span className="noir-dot" aria-hidden="true" />
                <span>{topStory?.minutes || 6} min read</span>
              </div>
              <Link to={topStoryHref} className="noir-btn noir-btn-primary noir-btn-lg">
                Read Story →
              </Link>
            </div>
            <div className="noir-carousel-dots" aria-hidden="true">
              <span className="is-active" />
              <span />
              <span />
              <span />
            </div>
          </article>
        </section>

        {/* Continue Reading */}
        <section className="noir-continue-section" aria-labelledby="continue-title">
          <header className="noir-section-head">
            <h2 id="continue-title">Continue Reading</h2>
            <Link to="/profile" className="noir-link-more">View history →</Link>
          </header>
          <div className="noir-continue-grid">
            {CONTINUE_READING.map((story) => (
              <Link to="/discover" key={story.id} className="noir-continue-card">
                <div
                  className="noir-continue-media"
                  style={{ backgroundImage: `url(${story.image})` }}
                >
                  <div className="noir-continue-progress-bar">
                    <div
                      className="noir-continue-progress-fill"
                      style={{ width: `${story.progress}%` }}
                    />
                  </div>
                </div>
                <div className="noir-continue-body">
                  <h3>{story.title}</h3>
                  <div className="noir-continue-meta">
                    <span>{story.author}</span>
                    <span className="noir-dot" aria-hidden="true" />
                    <span>{story.progress}% complete</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* New on Nobelo */}
        <section
          id="new-on-nobelo"
          className="noir-new-on-nobelo"
          aria-labelledby="new-on-nobelo-title"
        >
          <header className="noir-section-head">
            <h2 id="new-on-nobelo-title">New on Nobelo</h2>
            <Link to="/discover" className="noir-link-more">
              See all →
            </Link>
          </header>
          <div className="noir-new-on-edge-wrap">
            <div
              ref={newOnNobeloScrollRef}
              className={`noir-new-on-scroll${newOnHasOverflow ? ' noir-new-on-scroll--tail' : ''}`}
              role="region"
              aria-label="New on Nobelo — more stories to the right"
            >
              <div className="noir-new-on-grid">
                {newOnNobeloItems.map((item) => {
                  const href =
                    item._id && !String(item._id).startsWith('editorial-')
                      ? `/p/${item._id}`
                      : '/discover';
                  return (
                    <Link to={href} key={item._id} className="noir-new-on-card">
                      <div
                        className="noir-new-on-media"
                        style={
                          item.image ? { backgroundImage: `url(${item.image})` } : undefined
                        }
                      >
                        {!item.image ? (
                          <span className="noir-new-on-placeholder" aria-hidden="true">
                            ✦
                          </span>
                        ) : null}
                      </div>
                      <div className="noir-new-on-body">
                        <h3>{item.title}</h3>
                        <div className="noir-new-on-meta">
                          <span>{item.author}</span>
                          <span className="noir-dot" aria-hidden="true" />
                          <span>{item.minutes} min</span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
            {newOnHasOverflow ? (
              <>
                <div
                  className={`noir-new-on-edge-fade${newOnCanScrollRight ? '' : ' is-end'}`}
                  aria-hidden="true"
                />
                <button
                  type="button"
                  className="noir-new-on-edge-arrow"
                  onClick={scrollNewOnRailNext}
                  disabled={!newOnCanScrollRight}
                  aria-label="Show more new stories"
                >
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M10 6.5 15.5 12 10 17.5" />
                  </svg>
                </button>
              </>
            ) : null}
          </div>
        </section>

        {/* Top 10 stories in India */}
        <section
          id="top-10-india"
          className="noir-india-top-section"
          aria-labelledby="top-10-india-title"
        >
          <header className="noir-section-head">
            <h2 id="top-10-india-title">Top 10 stories in India</h2>
            <Link to="/discover" className="noir-link-more">
              Full chart →
            </Link>
          </header>
          <div
            className="noir-india-top-scroll"
            role="region"
            aria-label="India top 10 list, scroll for more"
          >
            <ol className="noir-india-top-list" start={1}>
              {TOP_10_INDIA_STORIES.map((story) => (
                <li key={story.id}>
                  <Link to="/discover" className="noir-india-top-card">
                    <span className="noir-india-top-rank" aria-hidden="true">
                      {String(story.rank).padStart(2, '0')}
                    </span>
                    <div
                      className="noir-india-top-media"
                      style={{ backgroundImage: `url(${story.image})` }}
                    />
                    <div className="noir-india-top-body">
                      <h3>{story.title}</h3>
                      <div className="noir-india-top-meta">
                        <span>{story.author}</span>
                        <span className="noir-dot" aria-hidden="true" />
                        <span>{story.minutes} min read</span>
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Footnote */}
        <footer className="noir-footer" aria-label="Site footer">
          <span>© {new Date().getFullYear()} Noir Editorial — a cinematic narrative journal.</span>
          <div className="noir-footer-links">
            <Link to="/discover">Discover</Link>
            <Link to="/trending">Trending</Link>
            <Link to="/login">Log in</Link>
          </div>
        </footer>

        </div>{/* end .noir-feed-area */}
      </main>

      <div className="noir-rails-wrap">
      {/* Fixed left rail: compact triggers open the same content in a modal */}
      <aside className="noir-left-panel noir-left-panel--triggers" aria-label="Sidebar shortcuts">
        <div className="nlp-rail-triggers">
          <button
            type="button"
            className="nlp-rail-trigger"
            onClick={() => setRailPanelOpen('trending')}
            aria-label="Trending"
          >
            <span className="nlp-rail-trigger-emoji" aria-hidden="true">🔥</span>
          </button>
          <button
            type="button"
            className="nlp-rail-trigger"
            onClick={() => setRailPanelOpen('genres')}
            aria-label="Genres"
          >
            <span className="nlp-rail-trigger-emoji" aria-hidden="true">🎭</span>
          </button>
          <button
            type="button"
            className="nlp-rail-trigger"
            onClick={() => setRailPanelOpen('quote')}
            aria-label="Quote of the day"
          >
            <span className="nlp-rail-trigger-emoji" aria-hidden="true">💬</span>
          </button>
          <button
            type="button"
            className="nlp-rail-trigger"
            onClick={() => setRailPanelOpen('creator')}
            aria-label="Creator spotlight"
          >
            <span className="nlp-rail-trigger-emoji" aria-hidden="true">🌟</span>
          </button>
        </div>
      </aside>
      </div>

      {railPanelOpen ? (
        <div
          className="nlp-rail-overlay"
          role="presentation"
          onClick={() => setRailPanelOpen(null)}
        >
          <div
            className="nlp-rail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="nlp-rail-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="nlp-rail-modal-close"
              onClick={() => setRailPanelOpen(null)}
              aria-label="Close panel"
            >
              ×
            </button>
            {railPanelOpen === 'trending' ? (
              <>
                <h2 id="nlp-rail-modal-title" className="nlp-rail-modal-title">🔥 Trending</h2>
                <div className="nlp-block">
                  <ul className="nlp-trending-list">
                    {RAIL_TRENDING_ITEMS.map((item) => (
                      <li key={item.rank} className="nlp-trending-item">
                        <span className="nlp-trending-rank">{item.rank}</span>
                        <span className="nlp-trending-info">
                          <span className="nlp-trending-title">{item.title}</span>
                          <span className="nlp-trending-meta">{item.type} · {item.views} views</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            ) : null}
            {railPanelOpen === 'genres' ? (
              <>
                <h2 id="nlp-rail-modal-title" className="nlp-rail-modal-title">🎭 Genres</h2>
                <div className="nlp-block">
                  <div className="nlp-tags">
                    {RAIL_GENRE_TAGS.map((tag) => (
                      <a key={tag} href={`/genre/${tag.slice(1).toLowerCase()}`} className="nlp-tag">{tag}</a>
                    ))}
                  </div>
                </div>
              </>
            ) : null}
            {railPanelOpen === 'quote' ? (
              <>
                <h2 id="nlp-rail-modal-title" className="nlp-rail-modal-title">💬 Quote</h2>
                <div className="nlp-block nlp-quote-card">
                  <blockquote className="nlp-quote">
                    <span className="nlp-quote-mark">❝</span>
                    <p>&ldquo;Words are, in my not-so-humble opinion, our most inexhaustible source of magic.&rdquo;</p>
                    <footer>— J.K. Rowling</footer>
                  </blockquote>
                </div>
              </>
            ) : null}
            {railPanelOpen === 'creator' ? (
              <>
                <h2 id="nlp-rail-modal-title" className="nlp-rail-modal-title">🌟 Spotlight</h2>
                <div className="nlp-block nlp-creator-spot">
                  <div className="nlp-creator-card">
                    <div className="nlp-creator-avatar">A</div>
                    <div className="nlp-creator-info">
                      <strong>Aanya Kapoor</strong>
                      <em>Poetry · Shayari</em>
                      <span>42.1k followers</span>
                    </div>
                    <a href="/creators/aanya-kapoor" className="nlp-follow-btn">Follow</a>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>
      ) : null}

  <button type="button" className="noir-fab" onClick={scrollTop} aria-label="Back to top">
        ↑
      </button>

      {activeStoryIndex !== null ? (
        <StoryViewer
          stories={stories}
          activeIndex={activeStoryIndex}
          onClose={() => setActiveStoryIndex(null)}
          onStep={(direction) => setActiveStoryIndex((current) => {
            if (current === null) return null;
            const next = current + direction;
            if (next < 0 || next >= stories.length) return null;
            return next;
          })}
        />
      ) : null}

      {/* ── Auth Modal ── */}
      {authModal && (
        <div className="auth-overlay" onClick={(e) => { if (e.target === e.currentTarget) closeAuth(); }} role="dialog" aria-modal="true" aria-label={authTab === 'login' ? 'Log in' : 'Create account'}>

          <div className="auth-glass">

            {/* Close */}
            <button type="button" className="auth-close auth-magnetic" onClick={closeAuth} aria-label="Close">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" width="18" height="18">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>

            {/* Logo / Brand */}
            {/* Decorative large quote mark background */}
            <div className="auth-deco-quote" aria-hidden="true">❝</div>

            <div className="auth-brand">
              <span className="auth-brand-logo">N</span>
              <div className="auth-brand-text">
                <span className="auth-brand-name">NOBELO</span>
                <span className="auth-brand-tagline">Stories · Podcasts · Poetry</span>
              </div>
            </div>

            {/* Tabs */}
            <div className="auth-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={authTab === 'login'}
                className={`auth-tab auth-magnetic ${authTab === 'login' ? 'is-active' : ''}`}
                onClick={() => switchAuth('login')}
              >
                Log in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authTab === 'signup'}
                className={`auth-tab auth-magnetic ${authTab === 'signup' ? 'is-active' : ''}`}
                onClick={() => switchAuth('signup')}
              >
                Sign up
              </button>
            </div>

            {/* Headline */}
            <p className="auth-headline">
              {authTab === 'login'
                ? ['Welcome back, storyteller.', 'Your stories missed you.', 'The mic is yours again.', 'Another chapter begins.'][Math.floor(Date.now() / 1000) % 4]
                : ['Join the narrative.', 'Your voice. Your story.', 'Every poem starts here.', 'The world needs your words.'][Math.floor(Date.now() / 1000) % 4]
              }
            </p>

            {/* Thematic genre pills */}
            <div className="auth-genre-pills" aria-hidden="true">
              <span className="auth-genre-pill">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="12" height="12"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
                Stories
              </span>
              <span className="auth-genre-pill">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="12" height="12"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
                Podcasts
              </span>
              <span className="auth-genre-pill">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="12" height="12"><path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/><line x1="16" y1="8" x2="2" y2="22"/><line x1="17.5" y1="15" x2="9" y2="15"/></svg>
                Poetry
              </span>
            </div>

            {/* Form */}
            <form className="auth-form" onSubmit={handleAuthSubmit} noValidate>
              {authTab === 'signup' && (
                <div className="auth-field auth-magnetic">
                  <label className="auth-label" htmlFor="auth-name">Full Name</label>
                  <div className="auth-input-wrap">
                    <svg className="auth-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
                    </svg>
                    <input
                      id="auth-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      className="auth-input"
                      placeholder="Your name"
                      value={authForm.name}
                      onChange={handleAuthInput}
                    />
                  </div>
                </div>
              )}

              <div className="auth-field auth-magnetic">
                <label className="auth-label" htmlFor="auth-email">Email</label>
                <div className="auth-input-wrap">
                  <svg className="auth-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
                  </svg>
                  <input
                    id="auth-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    className="auth-input"
                    placeholder="you@example.com"
                    value={authForm.email}
                    onChange={handleAuthInput}
                  />
                </div>
              </div>

              <div className="auth-field auth-magnetic">
                <div className="auth-label-row">
                  <label className="auth-label" htmlFor="auth-password">Password</label>
                  {authTab === 'login' && (
                    <button type="button" className="auth-forgot">Forgot password?</button>
                  )}
                </div>
                <div className="auth-input-wrap">
                  <svg className="auth-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                  </svg>
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={authTab === 'login' ? 'current-password' : 'new-password'}
                    className="auth-input"
                    placeholder="••••••••"
                    value={authForm.password}
                    onChange={handleAuthInput}
                  />
                  <button
                    type="button"
                    className="auth-pw-toggle"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="16" height="16"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="16" height="16"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                    )}
                  </button>
                </div>
              </div>

              {authNotice && <p className="auth-notice" role="status">{authNotice}</p>}
              {authError && <p className="auth-error" role="alert">{authError}</p>}

              <button
                type="submit"
                className={`auth-submit auth-magnetic ${authLoading ? 'is-loading' : ''}`}
                disabled={authLoading}
              >
                {authLoading ? (
                  <span className="auth-spinner" />
                ) : authTab === 'login' ? 'Log in' : 'Create account'}
              </button>
            </form>

            {/* Divider */}
            <div className="auth-divider auth-magnetic"><span>or continue with</span></div>

            {/* Social */}
            <div className="auth-socials">
              <button type="button" className="auth-social-btn auth-magnetic">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
                Google
              </button>
              <button type="button" className="auth-social-btn auth-magnetic">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0 1 12 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/></svg>
                GitHub
              </button>
            </div>

            {/* Switch */}
            <p className="auth-switch">
              {authTab === 'login' ? (
                <>Don&apos;t have an account? <button type="button" className="auth-switch-btn auth-magnetic" onClick={() => switchAuth('signup')}>Sign up</button></>
              ) : (
                <>Already have an account? <button type="button" className="auth-switch-btn auth-magnetic" onClick={() => switchAuth('login')}>Log in</button></>
              )}
            </p>

          </div>
        </div>
      )}
    </div>
  );
}
