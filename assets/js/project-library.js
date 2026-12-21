/**
 * Glyptic.in - Dynamic Project Library Engine
 * Handles:
 * 1. Interactive SVG Map of India (36 States & UTs with clickable labels)
 * 2. State-wise Project Listing with filters & pagination
 * 3. Dynamic Project Details with poster image + gallery & SEO metadata
 * 4. Clean URL routing with browser history support
 */

class ProjectLibraryApp {
  constructor() {
    // this.apiBase = window.API_CONFIG ? window.API_CONFIG.API_BASE : 'http://localhost:5000/api';
    this.apiBase = 'https://api.glyptic.in/api';
    this.statesData = [];
    this.currentRoute = { view: 'map', stateSlug: null, projectSlug: null };
    this.stateFilter = { search: '', category: 'all', industry: 'all', year: 'all', productType: 'all', page: 1 };

    this.loadLucideOnce();
    this.init();
  }

  // -------------------------------------------------------------------------
  // LUCIDE ICON HELPERS
  // -------------------------------------------------------------------------
  loadLucideOnce() {
    if (typeof lucide !== 'undefined') return;
    if (window.__lucideLoading) return;
    window.__lucideLoading = true;
    const s = document.createElement('script');
    s.src = 'https://unpkg.com/lucide@latest';
    s.async = true;
    s.onload = () => {
      window.__lucideLoading = false;
      this.refreshIcons();
    };
    document.head.appendChild(s);
  }

  refreshIcons() {
    if (typeof lucide !== 'undefined' && typeof lucide.createIcons === 'function') {
      lucide.createIcons();
    }
  }

  icon(name, size = 16) {
    return `<i data-lucide="${name}" style="width:${size}px;height:${size}px;display:inline-block;vertical-align:middle;stroke-width:2;flex-shrink:0;"></i>`;
  }

  async init() {
    // Determine route from URL
    this.parseRoute();

    // Listen to browser Back/Forward navigation
    window.addEventListener('popstate', () => {
      this.parseRoute();
      this.render();
    });

    // Initial render based on route
    await this.render();
  }

  // Parse current route from pathname or query params
  parseRoute() {
    const path = window.location.pathname;
    const urlParams = new URLSearchParams(window.location.search);

    // Support query param fallback: ?state=gujarat&project=slug
    const queryState = urlParams.get('state');
    const queryProject = urlParams.get('project');

    if (queryProject && queryState) {
      this.currentRoute = { view: 'project', stateSlug: queryState, projectSlug: queryProject };
      return;
    }
    if (queryState) {
      this.currentRoute = { view: 'state', stateSlug: queryState, projectSlug: null };
      return;
    }

    // Pathname parsing: /project-library/:stateSlug/:projectSlug
    const match = path.match(/\/project-library(?:\/([^\/]+)(?:\/([^\/]+))?)?/i);
    if (match) {
      const stateSlug = match[1];
      const projectSlug = match[2];

      if (projectSlug && stateSlug) {
        this.currentRoute = { view: 'project', stateSlug, projectSlug };
      } else if (stateSlug === 'all-projects') {
        this.currentRoute = { view: 'all', stateSlug, projectSlug: null };
      } else if (stateSlug) {
        this.currentRoute = { view: 'state', stateSlug, projectSlug: null };
      } else {
        this.currentRoute = { view: 'map', stateSlug: null, projectSlug: null };
      }
    } else {
      this.currentRoute = { view: 'map', stateSlug: null, projectSlug: null };
    }
  }

  // Push clean route to browser history
  navigate(url, title = 'Project Library | Glyptic') {
    if (window.location.pathname !== url) {
      window.history.pushState({}, title, url);
    }
    document.title = title;
    this.parseRoute();
    this.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async render() {
    const container = document.getElementById('project-library-root');
    if (!container) return;

    if (this.currentRoute.view === 'project') {
      await this.renderProjectDetails(this.currentRoute.stateSlug, this.currentRoute.projectSlug);
    } else if (this.currentRoute.view === 'all') {
      await this.renderStateListing('all-projects');
    } else if (this.currentRoute.view === 'state') {
      await this.renderStateListing(this.currentRoute.stateSlug);
    } else {
      await this.renderMapOverview();
    }
    this.refreshIcons();
  }

  // Helper to format backend uploaded image URL
getImageUrl(filename) {
  if (!filename) return 'assets/img/hero/glyptic-hero-background.jpg';

  if (filename.startsWith('http://') || filename.startsWith('https://')) {
    return filename;
  }

  const cleanPath = filename.replace(/^\/+/, '');

  if (cleanPath.startsWith('uploads/')) {
    return `https://api.glyptic.in/${cleanPath}`;
  }

  return `https://api.glyptic.in/uploads/${cleanPath}`;
}

  getDocumentDownloadUrl(projectDocument) {
    const filename = (projectDocument?.file || '').split('/').pop();
    if (!filename) return '';
    const downloadName = projectDocument.originalName || filename;
    return `${this.apiBase}/project-document-download/${encodeURIComponent(filename)}?name=${encodeURIComponent(downloadName)}`;
  }

  escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    })[character]);
  }

  // -------------------------------------------------------------------------
  // 1. MAP & OVERVIEW VIEW
  // -------------------------------------------------------------------------
  async renderMapOverview() {
    document.title = 'Project Library - State-Wise Installations Across India | Glyptic';
    this.updateMetaDescription('Explore Glyptic nationwide installation footprint across 28 Indian States & 8 Union Territories in Fire Safety, Gas Suppression, and Automation.');
    this.updateCanonicalUrl('https://glyptic.in/project-library');

    const root = document.getElementById('project-library-root');
    root.innerHTML = `
      <!-- Breadcrumbs -->
      <div class="library-breadcrumbs">
        <div class="container">
          <a href="index.html">Home</a>
          <span class="separator">/</span>
          <span class="current">Project Library</span>
        </div>
      </div>

      <!-- Hero & Map Section -->
      <section class="project-map-section">
        <div class="container">
          <div class="text-center">
            <span class="sub-title" style="color: var(--library-primary); font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; font-size: 0.9rem;">
              Nationwide Presence
            </span>
            <h1 class="map-header-title">India Interactive Project Library</h1>
            <p class="map-header-subtitle">
              Explore our turnkey installations, advanced fire detection networks, and life-safety projects across India. Click on any State or Union Territory on the interactive map to view verified case studies.
            </p>

            <!-- Stat Pills -->
            <div class="map-stats-bar">
              <div class="map-stat-pill">
                <span id="stat-total-states">36</span>
                <span>States &amp; UTs</span>
              </div>
              <div class="map-stat-pill">
                <strong id="stat-active-states">--</strong>
                <span>Active Regions</span>
              </div>
              <div class="map-stat-pill">
                <strong id="stat-covered-states">--</strong>
                <span>States with Projects</span>
              </div>
              <div class="map-stat-pill">
                <strong id="stat-total-projects">--</strong>
                <span>Published Installations</span>
              </div>
              <a id="all-projects-link" href="/project-library/all-projects" class="btn btn-primary" style="border-radius: 50px;display: inline-flex; align-items: center; gap: 7px; padding: 9px 16px; background: var(--library-primary); border-color: var(--library-primary); font-weight: 700;">
                All Projects ${this.icon('arrow-right', 15)}
              </a>
              
            </div>
          </div>

          <!-- SVG Map Wrapper -->
          <div class="india-map-wrapper">
            <span class="map-canvas-top-tag">INDIA</span>
            <div id="map-tooltip" class="map-floating-tooltip">
              <div class="tooltip-state-name" id="tooltip-state-name">State Name</div>
              <div class="tooltip-count-badge" id="tooltip-count-badge">0 Projects</div>
              <div class="tooltip-hint">
                Click to view projects ${this.icon('arrow-right', 12)}
              </div>
            </div>

            <div class="svg-container">
              <svg
                id="india-interactive-svg"
                class="india-svg-map"
                viewBox="0 0 612 696"
                xmlns="http://www.w3.org/2000/svg"
                role="img"
                aria-label="Interactive India Map"
                preserveAspectRatio="xMidYMid meet"
              >
                <g id="map-states-layer"></g>
                <g id="map-labels-layer"></g>
              </svg>
            </div>

            <!-- Map Legend -->
            <div class="map-reference-legend">
              <div class="legend-item">
                <span class="legend-color-bar active"></span>
                <span>Glyptic Project Presence</span>
              </div>
              <div class="legend-item">
                <span class="legend-color-bar inactive"></span>
                <span>Other Indian Regions</span>
              </div>
            </div>
          </div>

          <!-- Quick State Dropdown Selector -->
          <div class="quick-state-selector-wrapper">
            <label style="color: #94a3b8; font-size: 0.9rem; margin-bottom: 8px; display: block;">
              Or select your state from the quick dropdown:
            </label>
            <select id="quick-state-select">
              <option value="">-- Choose Indian State / Union Territory --</option>
            </select>
          </div>
        </div>
      </section>
    `;

    const allProjectsLink = root.querySelector('#all-projects-link');
    if (allProjectsLink) {
      allProjectsLink.addEventListener('click', (e) => {
        e.preventDefault();
        this.stateFilter = { search: '', category: 'all', industry: 'all', year: 'all', productType: 'all', page: 1 };
        this.navigate('/project-library/all-projects', 'All Projects | Glyptic Project Library');
      });
    }

    // Fetch States & Initialize SVG Map
    await this.fetchAndInitMap();
    this.refreshIcons();
  }

  // Fetch States API & build SVG paths + labels
  async fetchAndInitMap() {
    try {
      const res = await fetch(`${this.apiBase}/states`);
      if (!res.ok) throw new Error('Failed to load states');
      this.statesData = await res.json();

      // Update counters
      const activeCount = this.statesData.filter((s) => s.status === 'active').length;
      const coveredCount = this.statesData.filter((s) => (s.totalProjects || 0) > 0).length;
      const totalProjects = this.statesData.reduce((acc, s) => acc + (s.totalProjects || 0), 0);

      const elActive = document.getElementById('stat-active-states');
      const elCovered = document.getElementById('stat-covered-states');
      const elTotal = document.getElementById('stat-total-projects');
      if (elActive) elActive.textContent = activeCount;
      if (elCovered) elCovered.textContent = coveredCount;
      if (elTotal) elTotal.textContent = totalProjects;

      // Populate Quick Select
      const select = document.getElementById('quick-state-select');
      if (select) {
        select.innerHTML = '<option value="">-- Choose Indian State / Union Territory --</option>';
        this.statesData.forEach((st) => {
          const opt = document.createElement('option');
          opt.value = st.slug;
          opt.textContent = `${st.name} (${st.code})${st.totalProjects > 0 ? ` - ${st.totalProjects} Projects` : ''}`;
          select.appendChild(opt);
        });

        select.addEventListener('change', (e) => {
          if (e.target.value) {
            this.navigate(`/project-library/${e.target.value}`, `${e.target.options[e.target.selectedIndex].text} | Glyptic`);
          }
        });
      }

      // Build Map SVG
      this.buildSvgMap();
      this.refreshIcons();
    } catch (err) {
      console.error('fetchAndInitMap error:', err);
    }
  }

  // Find the visual centre of a state (point farthest from its edges)
  computeLabelPole(pathEl) {
    const svg = pathEl.ownerSVGElement;
    const pt = svg.createSVGPoint();
    const inside = (x, y) => { pt.x = x; pt.y = y; return pathEl.isPointInFill(pt); };
    const b = pathEl.getBBox();
    const DIRS = [[1,0],[-1,0],[0,1],[0,-1],[0.707,0.707],[-0.707,0.707],[0.707,-0.707],[-0.707,-0.707]];
    const N = 18;
    const stepLen = Math.max(1.5, Math.min(b.width, b.height) / 40);
    let best = { x: b.x + b.width / 2, y: b.y + b.height / 2, r: 0 };

    for (let i = 1; i < N; i++) {
      for (let j = 1; j < N; j++) {
        const x = b.x + (b.width * i) / N;
        const y = b.y + (b.height * j) / N;
        if (!inside(x, y)) continue;
        let r = Infinity, ok = true;
        for (const [dx, dy] of DIRS) {
          let d = stepLen;
          while (d < r && d < 250 && inside(x + dx * d, y + dy * d)) d += stepLen;
          if (d < r) r = d;
          if (r <= best.r) { ok = false; break; }
        }
        if (ok && r > best.r) best = { x, y, r };
      }
    }
    return { ...best, bbox: b };
  }

  // Build SVG map from INDIA_MAP_DATA
  buildSvgMap() {
    const mapData = window.INDIA_MAP_DATA || (typeof INDIA_MAP_DATA !== 'undefined' ? INDIA_MAP_DATA : null);
    if (!mapData || !mapData.length) {
      console.error('INDIA_MAP_DATA not found');
      return;
    }

    const NS = 'http://www.w3.org/2000/svg';
    const statesLayer = document.getElementById('map-states-layer');
    const labelsLayer = document.getElementById('map-labels-layer');
    const tooltip = document.getElementById('map-tooltip');
    const tooltipName = document.getElementById('tooltip-state-name');
    const tooltipCount = document.getElementById('tooltip-count-badge');
    const mapWrapper = document.querySelector('.india-map-wrapper');
    if (!statesLayer || !labelsLayer) return;

    statesLayer.innerHTML = '';
    labelsLayer.innerHTML = '';

    // Small states / UTs: label placed outside with a leader line.
    // at = label position, to = point on the state (null = auto centre)
    // fs = font size (default 6)
    const DEFAULT_OUTSIDE_FS = 6;
    const OUTSIDE = {
      'IN-DL': { at: [150, 214], anchor: 'end',    to: [189, 210] },
      'IN-CH': { at: [112, 160], anchor: 'end',    to: [179, 160] },
      'IN-SK': { at: [425, 203], anchor: 'middle', to: [425, 235] },
      'IN-GA': { at: [92, 528],  anchor: 'end',    to: [118, 514] },
      'IN-DD': { at: [8, 428],   anchor: 'start',  to: [53, 391], fs: 8 },
      'IN-DN': { at: [100, 450], anchor: 'end',    to: [103, 408] },
      'IN-PY': { at: [268, 612], anchor: 'start',  to: [243, 597] },
      'IN-LD': { at: [10, 590],  anchor: 'start',  to: [85, 610], fs: 8 },
      'IN-KL': { at: [126, 690], anchor: 'end',    to: null },
      'IN-AN': { at: null,       anchor: 'end',    to: null,      fs: 8 },
      'IN-ML': { at: [466, 312], anchor: 'middle', to: [485, 284] },
      'IN-TR': { at: [468, 364], anchor: 'end',    to: [492, 340] },
      'IN-MZ': { at: [548, 352], anchor: 'start',  to: [511, 350] },
      'IN-MN': { at: [586, 318], anchor: 'start',  to: [542, 306] },
      'IN-NL': { at: [588, 288], anchor: 'start',  to: [556, 275] },
    };

    // Display-name overrides (J&K path already includes Ladakh)
    const LABEL_TEXT = { 'IN-JK': 'Jammu & Kashmir|Ladakh' };

    const stateMap = {};
    this.statesData.forEach((s) => {
      stateMap[s.code] = s;
      stateMap[`IN-${s.code}`] = s;
      stateMap[s.slug] = s;
    });

    // Ladakh polygon was fake & overlapped J&K -> skip it
    const items = mapData.filter((i) => i.code !== 'IN-LA');
    const pathEls = {};

    // ---- 1) State paths
    items.forEach((item) => {
      const stateInfo = stateMap[item.code] || stateMap[item.code.replace('IN-', '')] || stateMap[item.slug] || null;
      const projectCount = stateInfo ? (stateInfo.totalProjects || 0) : 0;
      const hasProjects = projectCount > 0;

      const pathEl = document.createElementNS(NS, 'path');
      pathEl.setAttribute('id', item.code);
      pathEl.setAttribute('class', `india-state-path ${hasProjects ? 'has-projects' : ''}`);
      pathEl.setAttribute('d', item.path);
      pathEl.setAttribute('data-slug', item.slug);
      statesLayer.appendChild(pathEl);
      pathEls[item.code] = pathEl;

      pathEl.addEventListener('mouseenter', () => {
        pathEl.classList.add('is-hovered');
        if (tooltip && mapWrapper) {
          tooltipName.textContent = item.name;
          tooltipCount.textContent = `${projectCount} Published ${projectCount === 1 ? 'Project' : 'Projects'}`;
          tooltip.classList.add('show');
        }
      });
      pathEl.addEventListener('mousemove', (e) => {
        if (tooltip && mapWrapper) {
          const rect = mapWrapper.getBoundingClientRect();
          tooltip.style.left = `${e.clientX - rect.left}px`;
          tooltip.style.top = `${e.clientY - rect.top}px`;
        }
      });
      pathEl.addEventListener('mouseleave', () => {
        pathEl.classList.remove('is-hovered');
        if (tooltip) tooltip.classList.remove('show');
      });
      pathEl.addEventListener('click', () => {
        this.navigate(`/project-library/${item.slug}`, `${item.name} Projects | Glyptic`);
      });
    });

    // ---- 2) Labels (computed from real shape)
    const makeText = (lines, x, y, fs, anchor) => {
      const t = document.createElementNS(NS, 'text');
      t.setAttribute('class', 'india-state-label');
      t.setAttribute('x', x);
      t.setAttribute('y', y);
      t.style.fontSize = `${fs}px`;
      t.style.textAnchor = anchor;
      const lh = fs * 1.15;
      lines.forEach((ln, i) => {
        const ts = document.createElementNS(NS, 'tspan');
        ts.setAttribute('x', x);
        ts.setAttribute('dy', i === 0 ? -((lines.length - 1) * lh) / 2 : lh);
        ts.textContent = ln;
        t.appendChild(ts);
      });
      labelsLayer.appendChild(t);
      return t;
    };

    const wrap = (name) => {
      const n = name.replace(' and ', ' & ');
      if (n.length <= 12 || !n.includes(' ')) return [n];
      const mid = n.length / 2;
      let bestIdx = -1;
      for (let i = 0; i < n.length; i++) {
        if (n[i] === ' ' && (bestIdx < 0 || Math.abs(i - mid) < Math.abs(bestIdx - mid))) bestIdx = i;
      }
      return [n.slice(0, bestIdx), n.slice(bestIdx + 1)];
    };

    items.forEach((item) => {
      const pathEl = pathEls[item.code];
      const lines = LABEL_TEXT[item.code] ? LABEL_TEXT[item.code].split('|') : wrap(item.name);
      const maxLen = Math.max(...lines.map((l) => l.length));
      const out = OUTSIDE[item.code];

      if (out) {
        const pole = this.computeLabelPole(pathEl);
        const to = out.to || [pole.x, pole.y];
        let at = out.at;
        if (!at) {
          const b = pole.bbox; // Andaman: label to the left of the island chain
          at = [b.x - 10, b.y + b.height / 2];
        }
        const fs = out.fs || DEFAULT_OUTSIDE_FS;
        const lineEl = document.createElementNS(NS, 'line');
        lineEl.setAttribute('class', 'india-state-leader-line');
        const sx = at[0] + (out.anchor === 'end' ? 3 : out.anchor === 'start' ? -3 : 0);
        const sy = at[1] + (out.anchor === 'middle' ? (to[1] < at[1] ? -4 : 4) : 0);
        lineEl.setAttribute('x1', sx); lineEl.setAttribute('y1', sy);
        lineEl.setAttribute('x2', to[0]); lineEl.setAttribute('y2', to[1]);
        labelsLayer.appendChild(lineEl);

        const dot = document.createElementNS(NS, 'circle');
        dot.setAttribute('cx', to[0]); dot.setAttribute('cy', to[1]); dot.setAttribute('r', 1.4);
        dot.setAttribute('fill', '#ffffff');
        dot.setAttribute('pointer-events', 'none');
        labelsLayer.appendChild(dot);

        makeText(lines, at[0], at[1], fs, out.anchor);
        return;
      }

      // Inside label: size fitted to available space
      const pole = this.computeLabelPole(pathEl);
      let fs = (2 * pole.r * 1.15) / (maxLen * 0.55);
      fs = Math.min(fs, (2 * pole.r * 1.2) / (lines.length * 1.15));
      fs = Math.max(4.2, Math.min(10, fs));
      makeText(lines, pole.x, pole.y, fs, 'middle');
    });
  }

  // Fetch Featured Projects for map page
  async fetchFeaturedProjects() {
    const grid = document.getElementById('featured-projects-grid');
    if (!grid) return;

    try {
      const res = await fetch(`${this.apiBase}/projects?limit=6`);
      if (!res.ok) throw new Error('Failed to load featured projects');
      const projects = await res.json();

      if (projects.length === 0) {
        grid.innerHTML = `
          <div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: #64748b;">
            No projects published yet.
          </div>
        `;
        this.refreshIcons();
        return;
      }

      grid.innerHTML = projects.map((p) => this.renderProjectCardHtml(p)).join('');
      this.attachProjectCardEvents(grid);
      this.refreshIcons();
    } catch (err) {
      console.error('fetchFeaturedProjects error:', err);
    }
  }

  // -------------------------------------------------------------------------
  // 2. STATE-WISE PROJECT LISTING VIEW
  // -------------------------------------------------------------------------
  async renderStateListing(stateSlug) {
    const isAllProjects = stateSlug === 'all-projects';
    const root = document.getElementById('project-library-root');
    root.innerHTML = `
      <div class="library-breadcrumbs">
        <div class="container">
          <a href="index.html">Home</a>
          <span class="separator">/</span>
          <a href="/project-library" class="library-nav-link">Project Library</a>
          <span class="separator">/</span>
          <span id="breadcrumb-state" class="current">${isAllProjects ? 'All Projects' : 'Loading State...'}</span>
        </div>
      </div>

      <section class="state-listing-section">
        <div class="container">
          <!-- State Hero Card -->
          <div id="state-hero-box" class="state-hero-card">
            <div>
              <a href="/project-library" class="library-nav-link" style="color: var(--library-primary); font-weight: 600; text-decoration: none; font-size: 0.9rem; display: inline-flex; align-items: center; gap: 4px; margin-bottom: 8px;">
                ${this.icon('arrow-left', 14)} Back to India Map
              </a>
              <h1 id="state-hero-title" class="state-hero-title">
                ${isAllProjects ? 'All Projects' : 'Loading State Projects...'}
              </h1>
              <p style="color: #64748b; margin: 0; font-size: 0.95rem;">
                ${isAllProjects ? 'Browse verified Glyptic engineering projects and installations across India.' : 'Browse verified engineering projects, installations, and safety solutions in this region.'}
              </p>
            </div>
            <div>
              <span id="state-count-pill" class="state-projects-count-badge">0 Projects</span>
            </div>
          </div>

          <!-- Filter Toolbar -->
          <div class="library-filter-bar">
            <div class="library-filter-grid">
              <div>
                <input
                  type="text"
                  id="state-search-input"
                  class="filter-input"
                  placeholder="Search project title, location..."
                  value="${this.stateFilter.search || ''}"
                />
              </div>

              <div>
                <select id="state-year-select" class="filter-select">
                  <option value="all">All Years</option>
                </select>
              </div>

              <div>
                <select id="state-product-select" class="filter-select">
                  <option value="all">All Product Types</option>
                </select>
              </div>

              <div>
                <select id="state-category-select" class="filter-select">
                  <option value="all">All Categories</option>
                </select>
              </div>

              <div>
                <select id="state-industry-select" class="filter-select">
                  <option value="all">All Industries</option>
                </select>
              </div>

              <div>
                <button id="state-filter-reset" style="padding: 10px 16px; background: #e2e8f0; border: none; border-radius: 8px; color: #475569; cursor: pointer; font-size: 0.9rem; display: inline-flex; align-items: center; gap: 6px;">
                  ${this.icon('rotate-ccw', 14)} Reset
                </button>
              </div>
            </div>
          </div>

          <!-- Projects Grid Container -->
          <div id="state-projects-grid" class="projects-grid">
            <div style="grid-column: 1 / -1; text-align: center; padding: 60px; color: #64748b;">
              Loading projects...
            </div>
          </div>

          <!-- Pagination -->
          <div id="state-pagination-container"></div>
        </div>
      </section>
    `;

    // Intercept breadcrumbs & back buttons
    root.querySelectorAll('.library-nav-link').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        this.navigate(link.getAttribute('href'), 'Project Library | Glyptic');
      });
    });

    this.refreshIcons();
    await this.fetchStateProjects(stateSlug);
  }

  // Fetch projects for state listing
  async fetchStateProjects(stateSlug) {
    try {
      const isAllProjects = stateSlug === 'all-projects';
      const { search, category, industry, year, productType, page } = this.stateFilter;
      const params = new URLSearchParams({
        page: page || 1,
        limit: 12,
        search: search || '',
        category: category || 'all',
        industry: industry || 'all',
        year: year || 'all',
        productType: productType || 'all',
      });

      const projectsEndpoint = isAllProjects
        ? `${this.apiBase}/projects/all?${params.toString()}`
        : `${this.apiBase}/states/${stateSlug}/projects?${params.toString()}`;
      const res = await fetch(projectsEndpoint);
      if (!res.ok) {
        if (res.status === 404 && !isAllProjects) {
          this.renderStateNotFound(stateSlug);
          return;
        }
        throw new Error('Failed to load state projects');
      }

      const data = await res.json();
      const state = data.state;
      const projects = data.projects || [];
      const pagination = data.pagination || {};
      const filters = data.filters || {};

      // Update SEO
      document.title = isAllProjects
        ? 'All Projects & Installations | Glyptic Project Library'
        : `${state.name} Projects & Installations | Glyptic Project Library`;
      this.updateMetaDescription(isAllProjects
        ? 'Explore all published Glyptic engineering projects and installations across India.'
        : `Explore verified Glyptic turnkey engineering, fire alarm, and safety projects in ${state.name}.`);
      this.updateCanonicalUrl(`https://glyptic.in/project-library/${state.slug}`);

      // Update State Hero Box
      const elBreadcrumb = document.getElementById('breadcrumb-state');
      const elTitle = document.getElementById('state-hero-title');
      const elCount = document.getElementById('state-count-pill');

      if (elBreadcrumb) elBreadcrumb.textContent = isAllProjects ? 'All Projects' : state.name;
      if (elTitle) {
        elTitle.innerHTML = isAllProjects
          ? 'All Projects'
          : `${state.name} Projects <span class="state-code-badge">${state.code}</span>`;
      }
      if (elCount) {
        elCount.textContent = `${pagination.total || 0} ${pagination.total === 1 ? 'Project' : 'Projects'}`;
      }

      // Populate filter dropdowns
      this.populateListingFilters(filters);

      // Render Projects Cards
      const grid = document.getElementById('state-projects-grid');
      if (grid) {
        if (projects.length === 0) {
          grid.innerHTML = `
            <div class="empty-projects-card" style="grid-column: 1 / -1;">
              <div class="empty-projects-icon" style="color: #94a3b8;">
                ${this.icon('folder-open', 48)}
              </div>
              <h3 style="color: #0f172a; margin: 0 0 8px;">No Projects Found${isAllProjects ? '' : ` in ${state.name}`}</h3>
              <p style="color: #64748b; margin: 0 0 20px;">
                ${search || category !== 'all' || industry !== 'all' || year !== 'all' || productType !== 'all'
                  ? 'No projects match your current filters. Try resetting the filters.'
                  : isAllProjects
                    ? 'No published projects are available yet.'
                    : 'We are continually expanding our project library. Explore our completed works in other regions:'}
              </p>
              ${isAllProjects ? '' : `<div style="display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;">
                <a href="/project-library/gujarat" class="btn btn-primary library-nav-link" style="background: var(--library-primary); border-color: var(--library-primary);">
                  View Gujarat Projects
                </a>
                <a href="/project-library/maharashtra" class="btn btn-primary library-nav-link" style="background: #0284c7; border-color: #0284c7;">
                  View Maharashtra Projects
                </a>
                <a href="/project-library/rajasthan" class="btn btn-primary library-nav-link" style="background: #d97706; border-color: #d97706;">
                  View Rajasthan Projects
                </a>
              </div>`}
            </div>
          `;
          this.attachProjectCardEvents(grid);
        } else {
          grid.innerHTML = projects.map((p) => this.renderProjectCardHtml(p)).join('');
          this.attachProjectCardEvents(grid);
        }
      }

      // Render Pagination
      this.renderPaginationControls(pagination, stateSlug);
      this.attachFilterEvents(stateSlug);
      this.refreshIcons();
    } catch (err) {
      console.error('fetchStateProjects error:', err);
    }
  }

  // Populate Filter Selects
  populateListingFilters(filters) {
    const catSelect    = document.getElementById('state-category-select');
    const indSelect    = document.getElementById('state-industry-select');
    const yearSelect   = document.getElementById('state-year-select');
    const prodSelect   = document.getElementById('state-product-select');

    if (yearSelect && filters.years) {
      const curYear = this.stateFilter.year;
      yearSelect.innerHTML = '<option value="all">All Years</option>' +
        filters.years.map((y) => `<option value="${y}" ${y === curYear ? 'selected' : ''}>${y}</option>`).join('');
    }

    if (prodSelect && filters.productTypes) {
      const curProd = this.stateFilter.productType;
      prodSelect.innerHTML = '<option value="all">All Product Types</option>' +
        filters.productTypes.map((p) => `<option value="${p}" ${p === curProd ? 'selected' : ''}>${p}</option>`).join('');
    }

    if (catSelect && filters.categories) {
      const currentVal = this.stateFilter.category;
      catSelect.innerHTML = '<option value="all">All Categories</option>' +
        filters.categories.map((c) => `<option value="${c}" ${c === currentVal ? 'selected' : ''}>${c}</option>`).join('');
    }

    if (indSelect && filters.industries) {
      const currentVal = this.stateFilter.industry;
      indSelect.innerHTML = '<option value="all">All Industries</option>' +
        filters.industries.map((i) => `<option value="${i}" ${i === currentVal ? 'selected' : ''}>${i}</option>`).join('');
    }
  }

  // Attach filter event listeners
  attachFilterEvents(stateSlug) {
    const searchInput = document.getElementById('state-search-input');
    const catSelect   = document.getElementById('state-category-select');
    const indSelect   = document.getElementById('state-industry-select');
    const yearSelect  = document.getElementById('state-year-select');
    const prodSelect  = document.getElementById('state-product-select');
    const resetBtn    = document.getElementById('state-filter-reset');

    if (searchInput) {
      let debounceTimer;
      searchInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          this.stateFilter.search = e.target.value.trim();
          this.stateFilter.page = 1;
          this.fetchStateProjects(stateSlug);
        }, 400);
      });
    }

    if (yearSelect) {
      yearSelect.addEventListener('change', (e) => {
        this.stateFilter.year = e.target.value;
        this.stateFilter.page = 1;
        this.fetchStateProjects(stateSlug);
      });
    }

    if (prodSelect) {
      prodSelect.addEventListener('change', (e) => {
        this.stateFilter.productType = e.target.value;
        this.stateFilter.page = 1;
        this.fetchStateProjects(stateSlug);
      });
    }

    if (catSelect) {
      catSelect.addEventListener('change', (e) => {
        this.stateFilter.category = e.target.value;
        this.stateFilter.page = 1;
        this.fetchStateProjects(stateSlug);
      });
    }

    if (indSelect) {
      indSelect.addEventListener('change', (e) => {
        this.stateFilter.industry = e.target.value;
        this.stateFilter.page = 1;
        this.fetchStateProjects(stateSlug);
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        this.stateFilter = { search: '', category: 'all', industry: 'all', year: 'all', productType: 'all', page: 1 };
        if (searchInput) searchInput.value = '';
        if (catSelect)   catSelect.value   = 'all';
        if (indSelect)   indSelect.value   = 'all';
        if (yearSelect)  yearSelect.value  = 'all';
        if (prodSelect)  prodSelect.value  = 'all';
        this.fetchStateProjects(stateSlug);
      });
    }
  }

  // Render Project Card HTML
  renderProjectCardHtml(p) {
    const stateSlug = p.state?.slug || 'state';
    const stateName = p.state?.name || 'India';
    const projectUrl = `/project-library/${stateSlug}/${p.slug}`;
    const thumbUrl = this.getImageUrl(p.thumbnail);

    return `
      <div class="project-card">
        <div class="project-card-image-box">
          <a href="${projectUrl}" class="project-card-link">
            <img src="${thumbUrl}" alt="${p.title}" class="project-card-image" loading="lazy" />
          </a>
          ${p.category ? `<span class="project-card-category-tag">${p.category}</span>` : ''}
        </div>
        <div class="project-card-body">
         
          <div class="project-card-location">
            <span style="display: inline-flex; align-items: center; gap: 4px;">${this.icon('map-pin', 14)} ${p.location || stateName}</span>
          </div>
          <h3 class="project-card-title">
            <a href="${projectUrl}" class="project-card-link">${p.title}</a>
          </h3>
          <div class="project-card-footer" style="
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  padding-top: 0.25rem;
  margin-top: -0.5rem;
">
  <span style="font-size: 0.8rem; color: #94a3b8; font-weight: 500;">
    ${p.industry || stateName}
  </span>
  <a href="${projectUrl}" class="project-card-btn project-card-link" 
     style="
       display: inline-flex;
       align-items: center;
       gap: 6px;
       font-size: 0.95rem;
       font-weight: 600;
       padding: 4px 0;
     ">
    View Details ${this.icon('arrow-right', 15)}
  </a>
</div>
        </div>
      </div>
    `;
  }

  // Attach navigation events on cards
  attachProjectCardEvents(container) {
    container.querySelectorAll('.project-card-link, .library-nav-link').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const href = link.getAttribute('href');
        this.navigate(href);
      });
    });
  }

  // Render pagination
  renderPaginationControls(pagination, stateSlug) {
    const container = document.getElementById('state-pagination-container');
    if (!container || !pagination.totalPages || pagination.totalPages <= 1) {
      if (container) container.innerHTML = '';
      return;
    }

    let pagesHtml = '';
    for (let i = 1; i <= pagination.totalPages; i++) {
      pagesHtml += `
        <button
          class="pagination-btn ${i === pagination.page ? 'active' : ''}"
          data-page="${i}"
          style="padding: 8px 14px; border: 1px solid ${i === pagination.page ? 'var(--library-primary)' : '#cbd5e1'}; background: ${i === pagination.page ? 'var(--library-primary)' : '#fff'}; color: ${i === pagination.page ? '#fff' : '#334155'}; border-radius: 6px; cursor: pointer; font-weight: 600;"
        >
          ${i}
        </button>
      `;
    }

    container.innerHTML = `
      <div style="display: flex; justify-content: center; gap: 8px; margin-top: 30px;">
        ${pagesHtml}
      </div>
    `;

    container.querySelectorAll('.pagination-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const pageNum = parseInt(e.target.getAttribute('data-page'), 10);
        this.stateFilter.page = pageNum;
        this.fetchStateProjects(stateSlug);
        window.scrollTo({ top: 350, behavior: 'smooth' });
      });
    });

    this.refreshIcons();
  }

  renderStateNotFound(stateSlug) {
    const root = document.getElementById('project-library-root');
    root.innerHTML = `
      <div class="container" style="padding: 80px 20px; text-align: center;">
        <h2 style="font-size: 2.2rem; color: #0f172a;">State Not Found</h2>
        <p style="color: #64748b; font-size: 1.1rem; margin-bottom: 25px;">
          The state region &quot;${stateSlug}&quot; could not be found.
        </p>
        <a href="/project-library" class="btn btn-primary library-nav-link" style="background: var(--library-primary); border-color: var(--library-primary); display: inline-flex; align-items: center; gap: 6px;">
          ${this.icon('arrow-left', 14)} Return to India Map
        </a>
      </div>
    `;
    root.querySelector('.library-nav-link').addEventListener('click', (e) => {
      e.preventDefault();
      this.navigate('/project-library');
    });
    this.refreshIcons();
  }

  // -------------------------------------------------------------------------
  // 3. PROJECT DETAILS VIEW
  // -------------------------------------------------------------------------
  async renderProjectDetails(stateSlug, projectSlug) {
    const root = document.getElementById('project-library-root');
    root.innerHTML = `
      <div class="library-breadcrumbs">
        <div class="container">
          <a href="index.html">Home</a>
          <span class="separator">/</span>
          <a href="/project-library" class="library-nav-link">Project Library</a>
          <span class="separator">/</span>
          <a href="/project-library/${stateSlug}" id="breadcrumb-state-link" class="library-nav-link">State</a>
          <span class="separator">/</span>
          <span id="breadcrumb-project" class="current">Loading...</span>
        </div>
      </div>

      <section class="project-details-section">
        <div class="container">
          <div id="project-details-loading" style="text-align: center; padding: 60px; color: #64748b;">
            Loading project case study...
          </div>
          <div id="project-details-body" style="display: none;"></div>
        </div>
      </section>
    `;

    // Intercept breadcrumb links
    root.querySelectorAll('.library-nav-link').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        this.navigate(link.getAttribute('href'));
      });
    });

    this.refreshIcons();

    try {
      const res = await fetch(`${this.apiBase}/projects/${projectSlug}`);
      if (!res.ok) {
        this.renderProjectNotFound();
        return;
      }

      const { project, relatedProjects } = await res.json();
      const state = project.state || { name: 'India', slug: stateSlug, code: '' };

      // Update SEO Metadata dynamically
      const pageTitle = project.seoTitle || `${project.title} - ${state.name} | Glyptic Project Library`;
      document.title = pageTitle;
      this.updateMetaDescription(project.seoDescription || project.shortDescription || `Case study on ${project.title} executed in ${project.location}.`);
      this.updateCanonicalUrl(project.canonicalUrl || `https://glyptic.in/project-library/${state.slug}/${project.slug}`);
      this.updateOpenGraph(project, state);

      // Update Breadcrumbs
      const breadState = document.getElementById('breadcrumb-state-link');
      const breadProj = document.getElementById('breadcrumb-project');
      if (breadState) {
        breadState.textContent = state.name;
        breadState.setAttribute('href', `/project-library/${state.slug}`);
      }
      if (breadProj) breadProj.textContent = project.title;

      // Images preparation
      const mainImageSrc = this.getImageUrl(project.thumbnail || (project.images && project.images[0]?.image));
      const allImages = [];
      if (project.thumbnail) {
        allImages.push({ image: project.thumbnail, altText: project.title });
      }
      if (project.images && Array.isArray(project.images)) {
        project.images.forEach((img) => {
          if (!allImages.find((a) => a.image === img.image)) {
            allImages.push(img);
          }
        });
      }

      // First image = main poster. Gallery only gets the remaining images.
      const galleryImages = allImages.slice(1);

      const detailsContainer = document.getElementById('project-details-body');
      const loadingEl = document.getElementById('project-details-loading');
      if (loadingEl) loadingEl.style.display = 'none';
      if (detailsContainer) {
        detailsContainer.style.display = 'block';
        detailsContainer.innerHTML = `
          <!-- Meta tags / pills -->
          <div class="project-meta-pills">
            <span class="meta-pill meta-pill-state" style="display: inline-flex; align-items: center; gap: 5px;">
              ${this.icon('map-pin', 14)} ${project.location || state.name} (${state.code})
            </span>
            ${project.year ? `<span class="meta-pill meta-pill-year" style="display: inline-flex; align-items: center; gap: 5px;">${this.icon('calendar', 14)} ${project.year}</span>` : ''}
            ${project.category ? `<span class="meta-pill meta-pill-category" style="display: inline-flex; align-items: center; gap: 5px;">${this.icon('tag', 14)} ${project.category}</span>` : ''}
            ${project.industry ? `<span class="meta-pill meta-pill-industry" style="display: inline-flex; align-items: center; gap: 5px;">${this.icon('factory', 14)} ${project.industry}</span>` : ''}
          </div>

          <!-- Project Title -->
          <h1 class="project-main-title">${project.title}</h1>

          <!-- Customer & Channel Partner Banner -->
          ${(project.customerName || project.channelPartner) ? `
            <div class="project-client-banner">
              ${project.customerName ? `
                <div class="project-client-item">
                  <div class="project-client-icon customer-icon">${this.icon('handshake', 22)}</div>
                  <div class="project-client-text">
                    <span class="client-label">Customer</span>
                    <span class="client-value">${project.customerName}</span>
                  </div>
                </div>
              ` : ''}
              ${project.channelPartner ? `
                <div class="project-client-item">
                  <div class="project-client-icon partner-icon">${this.icon('link', 22)}</div>
                  <div class="project-client-text">
                    <span class="client-label">Channel Partner</span>
                    <span class="client-value">${project.channelPartner}</span>
                  </div>
                </div>
              ` : ''}
            </div>
          ` : ''}

          <!-- Main Poster Image (full, no crop) -->
          <div class="project-gallery-wrapper">
            <div class="project-main-image-container">
              <a href="${mainImageSrc}" data-fancybox="project-gallery" data-caption="${project.title}">
                <img id="detail-main-img" src="${mainImageSrc}" alt="${project.title}" class="project-main-image" />
              </a>
            </div>
          </div>

          <!-- Project Content & Specs Grid -->
          <div class="row project-details-layout">
          
            <div class="col-lg-8 project-details-content-column">
              <!-- Short Summary Box -->
              ${project.shortDescription ? `
                <div style="background: #f1f5f9; border-left: 4px solid var(--library-primary); padding: 18px 24px; border-radius: 8px; margin-bottom: 30px; font-size: 1.05rem; color: #334155; line-height: 1.6;">
                  ${project.shortDescription}
                </div>
              ` : ''}

              <!-- Case Study Section -->
              ${project.caseStudyText ? `
                <div class="project-info-card project-case-study-card">
                  <h4 style="display: flex; align-items: center; gap: 8px;">
                    ${this.icon('file-text', 18)} Case Study
                  </h4>
                  <div style="color: #334155; line-height: 1.8; font-size: 0.98rem;">
                    ${project.caseStudyText}
                  </div>
                </div>
              ` : ''}

              <!-- Project Scope Bullet Points -->
              ${project.projectScope && project.projectScope.length > 0 ? `
                <div class="project-info-card">
                  <h4 style="display: flex; align-items: center; gap: 8px;">
                    ${this.icon('target', 18)} Project Scope
                  </h4>
                  <ul class="project-scope-list">
                    ${project.projectScope.map((item) => `
                      <li class="project-scope-item">
                        <span class="scope-bullet"></span>
                        <span>${item.text}</span>
                      </li>
                    `).join('')}
                  </ul>
                </div>
              ` : ''}

              
            </div>

            <!-- Sidebar -->
            <div class="col-lg-4 project-summary-column">
              <!-- Project Overview Card -->
              <div class="project-overview-card">
                <h4>
                  Quick Summary
                </h4>

                <div class="project-overview-list">
                  <div>
                    <span>State / Region</span>
                    <strong>${state.name}</strong>
                  </div>

                  ${project.year ? `
                    <div>
                      <span>Project Year</span>
                      <strong>${project.year}</strong>
                    </div>
                  ` : ''}
                  ${project.customerName ? `
                    <div>
                      <span>Customer</span>
                      <strong>${project.customerName}</strong>
                    </div>
                  ` : ''}
                  ${project.channelPartner ? `
                    <div>
                      <span>Channel Partner</span>
                      <strong>${project.channelPartner}</strong>
                    </div>
                  ` : ''}
                  ${project.category ? `
                    <div>
                      <span>Product / System</span>
                      <strong>${project.category}</strong>
                    </div>
                  ` : ''}
                  ${project.industry ? `
                    <div>
                      <span>Industry Vertical</span>
                      <strong>${project.industry}</strong>
                    </div>
                  ` : ''}
                  <div>
                    <span>Status</span>
                    <strong class="project-overview-status">
                      ${this.icon('check-circle', 14)} Verified Installation
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <!-- Description -->
              ${project.description ? `
                <div class="project-description-content">
                  ${project.description}
                </div>
              ` : ''}

              <div class="project-consultation-side-action">
                <a href="contact.html" class="btn btn-primary project-consultation-button">
                  Get Engineering Consultation
                </a>
                ${project.projectDocument?.file ? `
                  <a
                    href="${this.getDocumentDownloadUrl(project.projectDocument)}"
                    class="btn project-document-download-button"
                  >
                    ${this.icon('download', 16)} Download ${this.escapeHtml(project.projectDocument.name || 'Project Document')}
                  </a>
                ` : ''}
              </div>
          <!-- Project Gallery Grid Section (remaining images, 2 columns) -->
          ${galleryImages.length > 0 ? `
            <div class="project-gallery-grid-section">
              <h3 class="gallery-grid-title">Project Gallery &amp; Installation Photos</h3>
              <p class="gallery-grid-subtitle">
                High-resolution field photographs and engineering installations for this project.
              </p>
              <div class="project-images-grid">
                ${galleryImages.map((img) => {
                  const url = this.getImageUrl(img.image);
                  return `
                    <a href="${url}" data-fancybox="project-gallery" data-caption="${img.altText || project.title}" class="project-gallery-grid-item">
                      <img src="${url}" alt="${img.altText || project.title}" class="project-gallery-grid-img" loading="lazy" />
                      <div class="project-gallery-zoom-badge">${this.icon('zoom-in', 18)}</div>
                      ${img.altText ? `<div class="project-gallery-caption">${img.altText}</div>` : ''}
                    </a>
                  `;
                }).join('')}
              </div>
            </div>
          ` : ''}

          <!-- Related Projects in this State -->
          ${relatedProjects && relatedProjects.length > 0 ? `
            <div style="margin-top: 60px;">
              <h3 style="font-size: 1.6rem; font-weight: 700; color: #0f172a; margin-bottom: 25px;">
                More Projects in ${state.name}
              </h3>
              <div class="projects-grid">
                ${relatedProjects.map((p) => this.renderProjectCardHtml(p)).join('')}
              </div>
            </div>
          ` : ''}
        `;

        // Initialize Fancybox if available
        if (window.Fancybox) {
          window.Fancybox.bind("[data-fancybox='project-gallery']", {
            Toolbar: { display: ['close'] },
          });
        }

        // Attach card links on related projects
        this.attachProjectCardEvents(detailsContainer);

        // Render lucide icons
        this.refreshIcons();
      }
    } catch (err) {
      console.error('renderProjectDetails error:', err);
      this.renderProjectNotFound();
    }
  }

  renderProjectNotFound() {
    const root = document.getElementById('project-library-root');
    root.innerHTML = `
      <div class="container" style="padding: 80px 20px; text-align: center;">
        <h2 style="font-size: 2.2rem; color: #0f172a;">Project Not Found</h2>
        <p style="color: #64748b; font-size: 1.1rem; margin-bottom: 25px;">
          The project case study you requested could not be located.
        </p>
        <a href="/project-library" class="btn btn-primary library-nav-link" style="background: var(--library-primary); border-color: var(--library-primary); display: inline-flex; align-items: center; gap: 6px;">
          ${this.icon('arrow-left', 14)} Return to Project Library
        </a>
      </div>
    `;
    root.querySelector('.library-nav-link').addEventListener('click', (e) => {
      e.preventDefault();
      this.navigate('/project-library');
    });
    this.refreshIcons();
  }

  // -------------------------------------------------------------------------
  // SEO Helper Methods
  // -------------------------------------------------------------------------
  updateMetaDescription(desc) {
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.appendChild(meta);
    }
    meta.content = desc;
  }

  updateCanonicalUrl(url) {
    let link = document.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.appendChild(link);
    }
    link.href = url;
  }

  updateOpenGraph(project, state) {
    const setOg = (property, content) => {
      let meta = document.querySelector(`meta[property="${property}"]`);
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('property', property);
        document.head.appendChild(meta);
      }
      meta.content = content;
    };

    setOg('og:title', project.seoTitle || project.title);
    setOg('og:description', project.seoDescription || project.shortDescription || '');
    setOg('og:url', project.canonicalUrl || window.location.href);
    setOg('og:type', 'article');
    if (project.thumbnail) {
      setOg('og:image', this.getImageUrl(project.thumbnail));
    }
  }
}

// Auto-boot on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  window.projectLibraryApp = new ProjectLibraryApp();
});
