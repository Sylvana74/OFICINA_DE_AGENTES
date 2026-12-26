'use strict';

(function () {
  const WORLD_WIDTH = 1000;
  const WORLD_HEIGHT = 640;
  const WALL_BOTTOM = 168;
  const TAU = Math.PI * 2;
  const FONT_FAMILY = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
  const LABEL_TOP = 44;
  const LABEL_WIDTH = 172;
  const LABEL_HEIGHT = 56;

  const COLORS = {
    wallTop: '#f8f2e6',
    wallBottom: '#eadfcb',
    wallTrim: '#d3bf9f',
    floorTop: '#e7d9c3',
    floorBottom: '#d5c1a2',
    ink: '#272531',
    muted: '#6e6879',
    surface: '#fffdf8',
    line: '#e0d7c7',
    accent: '#e8663a',
    accentStrong: '#c74a20',
    accentSoft: '#fde7dd',
    waiting: '#9791a6',
    working: '#3f7ce0',
    workingState: '#2b5fc4',
    workingBg: '#f4f8ff',
    ready: '#2f9e68',
    readyState: '#1f7b50',
    readyBg: '#f6fdf9',
    woodLight: '#e0a66f',
    woodTop: '#d79a63',
    woodMid: '#c78650',
    woodSide: '#9c6233',
    woodEdge: '#7f4d26',
    monitorFrame: '#343144',
    monitorInner: '#47435e',
    screenWaiting: '#c7c2d4',
    screenReady: '#6fd3a1',
    skin: '#f2c9a5',
    trousers: '#3a3648',
    shoe: '#2a2735'
  };

  const AGENT_STYLES = {
    orquestador: { color: '#5b6ee1', strong: '#4050c0', hair: '#2e2a45', skin: '#f2c9a5' },
    arquitecto: { color: '#2a9d8f', strong: '#1f7d72', hair: '#6b4423', skin: '#e9b98f' },
    implementador: { color: '#e8663a', strong: '#c44b21', hair: '#2f2a26', skin: '#f4cfa8' },
    qa: { color: '#8e5bd9', strong: '#6f40b8', hair: '#4a2f1f', skin: '#c98f68' },
    marketer: { color: '#d94f7a', strong: '#b53a62', hair: '#d9a441', skin: '#f2c9a5' }
  };

  const DEFAULT_AGENT_STYLE = { color: '#5b6ee1', strong: '#4050c0', hair: '#3b3345', skin: '#f2c9a5' };

  const DESK_LAYOUTS = {
    orquestador: {
      x: 500, y: 246, readyX: 392, readyY: 300, reportX: 392, reportY: 300,
      initialSpot: 'board', speed: 66
    },
    arquitecto: {
      x: 160, y: 384, readyX: 276, readyY: 406, reportX: 620, reportY: 304,
      initialSpot: 'left', speed: 62
    },
    implementador: {
      x: 420, y: 384, readyX: 540, readyY: 412, reportX: 662, reportY: 300,
      initialSpot: 'center', speed: 64
    },
    qa: {
      x: 682, y: 384, readyX: 800, readyY: 404, reportX: 704, reportY: 296,
      initialSpot: 'right', speed: 60
    },
    marketer: {
      x: 252, y: 532, readyX: 356, readyY: 548, reportX: 660, reportY: 264,
      initialSpot: 'topright', speed: 58
    }
  };

  const WAIT_SPOTS = [
    { id: 'board', x: 206, y: 236, kind: 'board' },
    { id: 'left', x: 46, y: 560, kind: 'free' },
    { id: 'center', x: 556, y: 520, kind: 'free' },
    { id: 'right', x: 922, y: 300, kind: 'free' },
    { id: 'topright', x: 628, y: 226, kind: 'free' },
    { id: 'coffee', x: 778, y: 580, kind: 'coffee' },
    { id: 'bottomleft', x: 418, y: 604, kind: 'free' },
    { id: 'bottomright', x: 636, y: 612, kind: 'free' }
  ];

  class OfficeView {
    constructor(documentRef) {
      this.document = documentRef || document;
      this.sceneEl = null;
      this.panelEl = null;

      this.agentIds = [];
      this.agents = {};
      this.stateLabels = {};
      this.hotspots = {};
      this.hotspotSpecs = {};

      this.onDeskSelect = null;
      this.panelHandlers = {};
      this.panelTemplates = [];
      this.currentAgentId = null;
      this.currentGuideText = '';

      this.elStateSelect = null;
      this.elGuideBtn = null;
      this.elTemplateSelect = null;
      this.elTemplateContent = null;
      this.elRequest = null;
      this.elMicBtn = null;
      this.elVoiceStatus = null;
      this.elBuildBtn = null;
      this.elFeedback = null;
      this.elPreview = null;

      this.canvasEl = null;
      this.ctx = null;
      this.engineReady = false;
      this.destroyed = false;
      this.reducedMotion = false;
      this.motionQuery = null;
      this.resizeObserver = null;
      this.rafId = null;
      this.lastTime = 0;
      this.elapsed = 0;
      this.pixelRatio = 1;
      this.sceneWidth = 0;
      this.sceneHeight = 0;
      this.viewScale = 1;
      this.viewOffsetX = 0;
      this.viewOffsetY = 0;
      this.hoverAgentId = null;
      this.activeAgentId = null;

      this.tickHandler = null;
      this.boundWindowResize = null;
      this.boundMotionChange = null;
      this.boundCanvasClick = null;
      this.boundCanvasMove = null;
      this.boundCanvasLeave = null;
    }

    init() {
      this.sceneEl = this.document.getElementById('office-scene');
      this.panelEl = this.document.getElementById('side-panel');
      this.ensureScene();
    }

    ensureScene() {
      if (this.engineReady || this.destroyed || !this.sceneEl) {
        return;
      }
      const canvas = this.createEl('canvas', ['office-canvas'], null);
      canvas.setAttribute('aria-hidden', 'true');
      let ctx = null;
      try {
        ctx = canvas.getContext('2d');
      } catch (error) {
        ctx = null;
      }
      if (!ctx) {
        return;
      }
      this.canvasEl = canvas;
      this.ctx = ctx;
      this.sceneEl.classList.add('office-scene--canvas');
      this.sceneEl.appendChild(canvas);

      this.tickHandler = this.tick.bind(this);
      this.setupMotionPreference();
      this.setupResizeHandling();

      this.boundCanvasClick = this.handleCanvasClick.bind(this);
      this.boundCanvasMove = this.handleCanvasPointerMove.bind(this);
      this.boundCanvasLeave = this.handleCanvasPointerLeave.bind(this);
      canvas.addEventListener('click', this.boundCanvasClick);
      canvas.addEventListener('pointermove', this.boundCanvasMove);
      canvas.addEventListener('pointerleave', this.boundCanvasLeave);

      this.engineReady = true;
      this.resizeScene();
    }

    setupMotionPreference() {
      this.motionQuery = null;
      this.reducedMotion = false;
      if (typeof window.matchMedia !== 'function') {
        return;
      }
      const query = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.motionQuery = query;
      this.reducedMotion = query.matches === true;
      this.boundMotionChange = this.handleMotionChange.bind(this);
      if (typeof query.addEventListener === 'function') {
        query.addEventListener('change', this.boundMotionChange);
      } else if (typeof query.addListener === 'function') {
        query.addListener(this.boundMotionChange);
      }
    }

    setupResizeHandling() {
      this.boundWindowResize = this.resizeScene.bind(this);
      window.addEventListener('resize', this.boundWindowResize);
      if (typeof window.ResizeObserver === 'function') {
        this.resizeObserver = new window.ResizeObserver(this.boundWindowResize);
        this.resizeObserver.observe(this.sceneEl);
      }
    }

    handleMotionChange(event) {
      if (event && typeof event.matches === 'boolean') {
        this.reducedMotion = event.matches;
      } else if (this.motionQuery) {
        this.reducedMotion = this.motionQuery.matches === true;
      }
      if (this.reducedMotion) {
        this.stopLoop();
        this.settleAllAgents();
        this.drawScene();
        return;
      }
      this.restoreWaitTimers();
      this.startLoop();
    }

    resizeScene() {
      if (!this.canvasEl || !this.sceneEl) {
        return;
      }
      const width = this.sceneEl.clientWidth;
      const height = this.sceneEl.clientHeight;
      if (width <= 0 || height <= 0) {
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pixelWidth = Math.max(1, Math.round(width * dpr));
      const pixelHeight = Math.max(1, Math.round(height * dpr));
      if (this.canvasEl.width !== pixelWidth || this.canvasEl.height !== pixelHeight) {
        this.canvasEl.width = pixelWidth;
        this.canvasEl.height = pixelHeight;
      }
      this.pixelRatio = dpr;
      this.sceneWidth = width;
      this.sceneHeight = height;
      const scale = Math.min(width / WORLD_WIDTH, height / WORLD_HEIGHT);
      this.viewScale = scale;
      this.viewOffsetX = (width - WORLD_WIDTH * scale) / 2;
      this.viewOffsetY = (height - WORLD_HEIGHT * scale) / 2;
      this.updateHotspotLayout();
      this.drawScene();
    }

    requestDraw() {
      if (!this.engineReady) {
        return;
      }
      if (this.reducedMotion) {
        this.drawScene();
        return;
      }
      if (this.rafId === null) {
        this.startLoop();
      }
    }

    startLoop() {
      if (!this.engineReady || this.destroyed || this.reducedMotion) {
        return;
      }
      if (this.rafId !== null) {
        return;
      }
      this.lastTime = 0;
      this.rafId = window.requestAnimationFrame(this.tickHandler);
    }

    stopLoop() {
      if (this.rafId !== null && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(this.rafId);
      }
      this.rafId = null;
      this.lastTime = 0;
    }

    tick(timestamp) {
      this.rafId = null;
      if (!this.engineReady || this.destroyed) {
        return;
      }
      if (this.reducedMotion) {
        this.drawScene();
        return;
      }
      if (this.lastTime === 0) {
        this.lastTime = timestamp;
      }
      let dt = (timestamp - this.lastTime) / 1000;
      this.lastTime = timestamp;
      if (dt < 0) {
        dt = 0;
      }
      if (dt > 0.1) {
        dt = 0.1;
      }
      this.elapsed += dt;
      this.updateAgents(dt);
      this.drawScene();
      this.rafId = window.requestAnimationFrame(this.tickHandler);
    }

    destroy() {
      if (this.destroyed) {
        return;
      }
      this.destroyed = true;
      this.stopLoop();
      if (this.resizeObserver) {
        this.resizeObserver.disconnect();
        this.resizeObserver = null;
      }
      if (this.boundWindowResize) {
        window.removeEventListener('resize', this.boundWindowResize);
        this.boundWindowResize = null;
      }
      if (this.motionQuery && this.boundMotionChange) {
        if (typeof this.motionQuery.removeEventListener === 'function') {
          this.motionQuery.removeEventListener('change', this.boundMotionChange);
        } else if (typeof this.motionQuery.removeListener === 'function') {
          this.motionQuery.removeListener(this.boundMotionChange);
        }
      }
      if (this.canvasEl) {
        if (this.boundCanvasClick) {
          this.canvasEl.removeEventListener('click', this.boundCanvasClick);
        }
        if (this.boundCanvasMove) {
          this.canvasEl.removeEventListener('pointermove', this.boundCanvasMove);
        }
        if (this.boundCanvasLeave) {
          this.canvasEl.removeEventListener('pointerleave', this.boundCanvasLeave);
        }
      }
      this.engineReady = false;
    }

    createEl(tagName, classNames, text) {
      const el = this.document.createElement(tagName);
      if (classNames) {
        for (const className of classNames) {
          el.classList.add(className);
        }
      }
      if (typeof text === 'string') {
        el.textContent = text;
      }
      return el;
    }

    bindDeskSelection(handler) {
      this.onDeskSelect = typeof handler === 'function' ? handler : null;
    }

    bindPanelHandlers(handlers) {
      this.panelHandlers = handlers || {};
    }

    notifyPanelHandler(name, value) {
      const handler = this.panelHandlers[name];
      if (typeof handler === 'function') {
        handler(value);
      }
    }

    getDeskLayout(agentId, index) {
      if (DESK_LAYOUTS[agentId]) {
        return DESK_LAYOUTS[agentId];
      }
      const column = index % 3;
      const row = Math.floor(index / 3) % 2;
      const x = 180 + column * 300;
      const y = 300 + row * 170;
      return {
        x: x,
        y: y,
        readyX: x + 112,
        readyY: y + 14,
        reportX: 620 + column * 30,
        reportY: 300,
        initialSpot: WAIT_SPOTS[(index + 2) % WAIT_SPOTS.length],
        speed: 62
      };
    }

    getSpotById(spotId) {
      for (let i = 0; i < WAIT_SPOTS.length; i++) {
        if (WAIT_SPOTS[i].id === spotId) {
          return WAIT_SPOTS[i];
        }
      }
      return WAIT_SPOTS[0];
    }

    buildAgentAriaLabel(agent) {
      const stateLabel = agent.stateLabel || this.stateLabels[agent.state] || agent.state;
      return agent.number + ' ' + agent.name + ', ' + agent.role + '. Estado: ' + stateLabel + '.';
    }

    renderScene(agents, stateOptions) {
      if (!this.sceneEl) {
        return;
      }
      this.agentIds = [];
      this.agents = {};
      this.stateLabels = {};

      if (stateOptions) {
        for (const option of stateOptions) {
          this.stateLabels[option.id] = option.label;
        }
      }

      this.ensureScene();
      this.clearHotspots();

      const list = Array.isArray(agents) ? agents : [];
      for (let i = 0; i < list.length; i++) {
        const agent = list[i];
        if (!agent || !agent.id || this.agents[agent.id]) {
          continue;
        }
        const layout = this.getDeskLayout(agent.id, i);
        const style = AGENT_STYLES[agent.id] || DEFAULT_AGENT_STYLE;
        const state = agent.state || 'waiting';
        const stateLabel = this.stateLabels[state] || state;
        const initialSpot = this.getSpotById(layout.initialSpot);

        const sceneAgent = {
          id: agent.id,
          number: agent.number || '',
          name: agent.name || '',
          role: agent.role || '',
          deskX: layout.x,
          deskY: layout.y,
          seatX: layout.x + 14,
          seatY: layout.y - 10,
          readyX: layout.readyX,
          readyY: layout.readyY,
          reportX: layout.reportX,
          reportY: layout.reportY,
          initialSpot: initialSpot,
          style: style,
          state: state,
          stateLabel: stateLabel,
          x: initialSpot.x,
          y: initialSpot.y,
          facing: 1,
          mode: 'idle',
          pendingStep: '',
          path: [],
          currentSpot: initialSpot,
          speed: layout.speed || 62,
          phase: i * 1.37 + 0.6,
          stepPhase: 0,
          pauseTimer: 0,
          waitTimer: 1.6 + i * 0.9,
          idleTimer: 2.2 + i * 0.5,
          bubble: '',
          bubbleTimer: 0
        };

        if (state === 'working') {
          sceneAgent.x = sceneAgent.seatX;
          sceneAgent.y = sceneAgent.seatY;
          sceneAgent.mode = 'sitting';
          sceneAgent.currentSpot = null;
        } else if (state === 'ready') {
          sceneAgent.x = sceneAgent.readyX;
          sceneAgent.y = sceneAgent.readyY;
          sceneAgent.mode = 'idle';
          sceneAgent.currentSpot = null;
        } else if (initialSpot.kind === 'coffee') {
          sceneAgent.bubble = 'coffee';
        }

        this.agents[agent.id] = sceneAgent;
        this.agentIds.push(agent.id);
        this.createHotspot(sceneAgent);
      }

      this.updateHotspotLayout();
      this.startLoop();
      this.requestDraw();
    }

    clearHotspots() {
      const ids = Object.keys(this.hotspots);
      for (let i = 0; i < ids.length; i++) {
        const button = this.hotspots[ids[i]];
        if (button && button.parentNode) {
          button.parentNode.removeChild(button);
        }
      }
      this.hotspots = {};
      this.hotspotSpecs = {};
    }

    createHotspot(agent) {
      if (!this.sceneEl) {
        return;
      }
      const button = this.createEl('button', ['office-hotspot'], null);
      button.type = 'button';
      button.setAttribute('data-agent-id', agent.id);
      button.setAttribute('aria-controls', 'side-panel');
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-label', this.buildAgentAriaLabel(agent));
      if (!this.engineReady) {
        button.classList.add('sr-only');
      }
      button.addEventListener('click', this.handleDeskClick.bind(this, agent.id));
      this.sceneEl.appendChild(button);
      this.hotspots[agent.id] = button;
      this.hotspotSpecs[agent.id] = {
        x: agent.deskX - 92,
        y: agent.deskY - 112,
        w: 184,
        h: 216
      };
    }

    updateHotspotLayout() {
      if (!this.engineReady) {
        return;
      }
      for (let i = 0; i < this.agentIds.length; i++) {
        const id = this.agentIds[i];
        const button = this.hotspots[id];
        const spec = this.hotspotSpecs[id];
        if (!button || !spec) {
          continue;
        }
        const left = this.viewOffsetX + spec.x * this.viewScale;
        const top = this.viewOffsetY + spec.y * this.viewScale;
        const width = spec.w * this.viewScale;
        const height = spec.h * this.viewScale;
        button.style.left = left.toFixed(2) + 'px';
        button.style.top = top.toFixed(2) + 'px';
        button.style.width = width.toFixed(2) + 'px';
        button.style.height = height.toFixed(2) + 'px';
      }
    }

    updateDeskState(agentId, stateId, stateLabel) {
      const agent = this.agents[agentId];
      const labelText = stateLabel || this.stateLabels[stateId] || stateId;
      if (agent) {
        const previousState = agent.state;
        agent.state = stateId;
        agent.stateLabel = labelText;
        const hotspot = this.hotspots[agentId];
        if (hotspot) {
          hotspot.setAttribute('aria-label', this.buildAgentAriaLabel(agent));
        }
        if (previousState !== stateId) {
          this.handleStateTransition(agent);
        }
        this.requestDraw();
      }
      if (this.currentAgentId === agentId && this.elStateSelect) {
        this.elStateSelect.value = stateId;
      }
    }

    setActiveDesk(agentId) {
      this.activeAgentId = agentId || null;
      for (let i = 0; i < this.agentIds.length; i++) {
        const id = this.agentIds[i];
        const hotspot = this.hotspots[id];
        if (!hotspot) {
          continue;
        }
        if (id === agentId) {
          hotspot.setAttribute('aria-expanded', 'true');
        } else {
          hotspot.setAttribute('aria-expanded', 'false');
        }
      }
      this.requestDraw();
    }

    updateAgents(dt) {
      for (let i = 0; i < this.agentIds.length; i++) {
        const agent = this.agents[this.agentIds[i]];
        if (agent.bubbleTimer > 0) {
          agent.bubbleTimer -= dt;
          if (agent.bubbleTimer <= 0) {
            agent.bubbleTimer = 0;
            if (agent.bubble === 'check') {
              agent.bubble = '';
            }
          }
        }
        if (agent.mode === 'walk') {
          this.updateWalkingAgent(agent, dt);
        } else if (agent.mode === 'pause') {
          agent.pauseTimer -= dt;
          if (agent.pauseTimer <= 0) {
            agent.pauseTimer = 0;
            this.finishAgentStep(agent);
          }
        } else if (agent.mode === 'idle') {
          this.updateIdleAgent(agent, dt);
        }
      }
    }

    updateWalkingAgent(agent, dt) {
      if (agent.path.length === 0) {
        this.finishAgentStep(agent);
        return;
      }
      const target = agent.path[0];
      const dx = target.x - agent.x;
      const dy = target.y - agent.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const step = agent.speed * dt;
      if (distance <= step + 0.5) {
        agent.x = target.x;
        agent.y = target.y;
        agent.path.shift();
        if (agent.path.length === 0) {
          this.finishAgentStep(agent);
        }
        return;
      }
      agent.x += (dx / distance) * step;
      agent.y += (dy / distance) * step;
      if (dx > 0.3) {
        agent.facing = 1;
      } else if (dx < -0.3) {
        agent.facing = -1;
      }
      agent.stepPhase += dt * 10.5;
    }

    updateIdleAgent(agent, dt) {
      if (agent.state === 'waiting') {
        agent.waitTimer -= dt;
        if (agent.waitTimer <= 0) {
          this.chooseWaitingDestination(agent);
        }
        return;
      }
      if (agent.state === 'ready') {
        agent.idleTimer -= dt;
        if (agent.idleTimer <= 0) {
          agent.facing = agent.facing >= 0 ? -1 : 1;
          agent.idleTimer = 2.4 + Math.random() * 2.6;
        }
      }
    }

    isSpotTaken(spot, agent) {
      for (let i = 0; i < this.agentIds.length; i++) {
        const other = this.agents[this.agentIds[i]];
        if (other.id === agent.id || other.mode === 'sitting') {
          continue;
        }
        if (Math.abs(other.x - spot.x) < 48 && Math.abs(other.y - spot.y) < 34) {
          return true;
        }
      }
      return false;
    }

    chooseWaitingDestination(agent) {
      let choice = null;
      let fallback = null;
      const start = Math.floor(Math.random() * WAIT_SPOTS.length);
      for (let i = 0; i < WAIT_SPOTS.length; i++) {
        const spot = WAIT_SPOTS[(start + i) % WAIT_SPOTS.length];
        if (agent.currentSpot && spot.id === agent.currentSpot.id) {
          continue;
        }
        if (!fallback) {
          fallback = spot;
        }
        if (!this.isSpotTaken(spot, agent)) {
          choice = spot;
          break;
        }
      }
      if (!choice) {
        choice = fallback || WAIT_SPOTS[0];
      }
      agent.currentSpot = choice;
      agent.bubble = '';
      agent.bubbleTimer = 0;
      const jitterX = Math.random() * 16 - 8;
      const jitterY = Math.random() * 8 - 4;
      this.walkTo(agent, choice.x + jitterX, choice.y + jitterY, 'waitPause');
    }

    walkTo(agent, x, y, nextStep) {
      agent.path = [{ x: x, y: y }];
      agent.mode = 'walk';
      agent.pendingStep = nextStep;
      agent.pauseTimer = 0;
      agent.bubble = '';
      agent.bubbleTimer = 0;
    }

    finishAgentStep(agent) {
      const step = agent.pendingStep;
      agent.pendingStep = '';
      if (step === 'sit') {
        agent.x = agent.seatX;
        agent.y = agent.seatY;
        agent.mode = 'sitting';
        agent.path = [];
        agent.facing = 1;
        return;
      }
      if (step === 'waitPause') {
        agent.mode = 'pause';
        agent.pauseTimer = 0.7 + Math.random() * 0.9;
        agent.pendingStep = 'waitIdle';
        return;
      }
      if (step === 'waitIdle') {
        agent.mode = 'idle';
        agent.waitTimer = 2.8 + Math.random() * 4.2;
        if (agent.currentSpot && agent.currentSpot.kind === 'coffee') {
          agent.bubble = 'coffee';
        }
        return;
      }
      if (step === 'report') {
        agent.mode = 'pause';
        agent.pauseTimer = 1.05;
        agent.pendingStep = 'reportDone';
        agent.facing = -1;
        agent.bubble = 'check';
        agent.bubbleTimer = 0;
        return;
      }
      if (step === 'reportDone') {
        agent.bubble = '';
        agent.bubbleTimer = 0;
        this.walkTo(agent, agent.readyX, agent.readyY, 'settle');
        return;
      }
      if (step === 'settle') {
        agent.mode = 'idle';
        agent.idleTimer = 2.6 + Math.random() * 2.6;
        agent.bubble = 'check';
        agent.bubbleTimer = 1.9;
        return;
      }
      agent.mode = 'idle';
    }

    handleStateTransition(agent) {
      agent.bubble = '';
      agent.bubbleTimer = 0;
      if (this.reducedMotion) {
        this.snapAgentToState(agent);
        return;
      }
      if (agent.state === 'working') {
        agent.currentSpot = null;
        const dx = agent.seatX - agent.x;
        const dy = agent.seatY - agent.y;
        if (dx * dx + dy * dy < 9) {
          agent.x = agent.seatX;
          agent.y = agent.seatY;
          agent.mode = 'sitting';
          agent.path = [];
          agent.pendingStep = '';
          agent.facing = 1;
          return;
        }
        this.walkTo(agent, agent.seatX, agent.seatY, 'sit');
        return;
      }
      if (agent.state === 'ready') {
        agent.currentSpot = null;
        this.walkTo(agent, agent.reportX, agent.reportY, 'report');
        return;
      }
      this.chooseWaitingDestination(agent);
    }

    snapAgentToState(agent) {
      agent.path = [];
      agent.pendingStep = '';
      agent.pauseTimer = 0;
      agent.bubble = '';
      agent.bubbleTimer = 0;
      if (agent.state === 'working') {
        agent.x = agent.seatX;
        agent.y = agent.seatY;
        agent.mode = 'sitting';
        agent.facing = 1;
        agent.currentSpot = null;
        return;
      }
      if (agent.state === 'ready') {
        agent.x = agent.readyX;
        agent.y = agent.readyY;
        agent.mode = 'idle';
        agent.facing = 1;
        agent.idleTimer = 2.8;
        agent.currentSpot = null;
        return;
      }
      agent.x = agent.initialSpot.x;
      agent.y = agent.initialSpot.y;
      agent.mode = 'idle';
      agent.facing = 1;
      agent.currentSpot = agent.initialSpot;
      agent.waitTimer = 3.5;
      if (agent.initialSpot.kind === 'coffee') {
        agent.bubble = 'coffee';
      }
    }

    settleAllAgents() {
      for (let i = 0; i < this.agentIds.length; i++) {
        this.snapAgentToState(this.agents[this.agentIds[i]]);
      }
    }

    restoreWaitTimers() {
      for (let i = 0; i < this.agentIds.length; i++) {
        const agent = this.agents[this.agentIds[i]];
        if (agent.mode !== 'idle') {
          continue;
        }
        if (agent.state === 'waiting' && agent.waitTimer <= 0) {
          agent.waitTimer = 1.8 + i * 0.6;
        }
        if (agent.state === 'ready' && agent.idleTimer <= 0) {
          agent.idleTimer = 2.2;
        }
      }
    }

    setHoverAgent(agentId) {
      if (agentId === this.hoverAgentId) {
        return;
      }
      this.hoverAgentId = agentId;
      if (this.canvasEl) {
        this.canvasEl.style.cursor = agentId ? 'pointer' : 'default';
      }
      this.requestDraw();
    }

    getWorldPoint(event) {
      if (!this.canvasEl || this.viewScale <= 0 || !event) {
        return null;
      }
      const rect = this.canvasEl.getBoundingClientRect();
      if (!rect || rect.width <= 0 || rect.height <= 0) {
        return null;
      }
      const ratioX = this.sceneWidth / rect.width;
      const ratioY = this.sceneHeight / rect.height;
      const cssX = (event.clientX - rect.left) * ratioX;
      const cssY = (event.clientY - rect.top) * ratioY;
      return {
        x: (cssX - this.viewOffsetX) / this.viewScale,
        y: (cssY - this.viewOffsetY) / this.viewScale
      };
    }

    hitTest(worldX, worldY) {
      for (let i = this.agentIds.length - 1; i >= 0; i--) {
        const agent = this.agents[this.agentIds[i]];
        if (
          worldX >= agent.x - 28 &&
          worldX <= agent.x + 28 &&
          worldY >= agent.y - 104 &&
          worldY <= agent.y + 10
        ) {
          return agent.id;
        }
      }
      for (let i = this.agentIds.length - 1; i >= 0; i--) {
        const agent = this.agents[this.agentIds[i]];
        if (
          worldX >= agent.deskX - 90 &&
          worldX <= agent.deskX + 90 &&
          worldY >= agent.deskY - 70 &&
          worldY <= agent.deskY + 104
        ) {
          return agent.id;
        }
      }
      return null;
    }

    handleCanvasPointerMove(event) {
      if (!this.engineReady) {
        return;
      }
      const point = this.getWorldPoint(event);
      let hitId = null;
      if (point) {
        hitId = this.hitTest(point.x, point.y);
      }
      this.setHoverAgent(hitId);
    }

    handleCanvasPointerLeave() {
      this.setHoverAgent(null);
    }

    handleCanvasClick(event) {
      if (!this.engineReady) {
        return;
      }
      const point = this.getWorldPoint(event);
      if (!point) {
        return;
      }
      const hitId = this.hitTest(point.x, point.y);
      if (hitId) {
        this.handleDeskClick(hitId);
      }
    }

    drawScene() {
      if (!this.ctx || !this.canvasEl || this.sceneWidth <= 0 || this.sceneHeight <= 0) {
        return;
      }
      const ctx = this.ctx;
      const dpr = this.pixelRatio;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, this.sceneWidth, this.sceneHeight);
      this.drawBackdrop(ctx);
      ctx.setTransform(
        dpr * this.viewScale,
        0,
        0,
        dpr * this.viewScale,
        dpr * this.viewOffsetX,
        dpr * this.viewOffsetY
      );
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      ctx.clip();
      this.drawWall(ctx);
      this.drawFloor(ctx);
      this.drawPlant(ctx, 44, 214, 0.9);
      this.drawCoffeeCorner(ctx);
      this.drawEntities(ctx);
      this.drawAgentBubbles(ctx);
      ctx.restore();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.drawFrame(ctx);
    }

    drawBackdrop(ctx) {
      const wallBottomPx = this.viewOffsetY + WALL_BOTTOM * this.viewScale;
      const floorBottomPx = this.viewOffsetY + WORLD_HEIGHT * this.viewScale;
      const wallGrad = ctx.createLinearGradient(0, this.viewOffsetY, 0, wallBottomPx);
      wallGrad.addColorStop(0, COLORS.wallTop);
      wallGrad.addColorStop(1, COLORS.wallBottom);
      ctx.fillStyle = wallGrad;
      ctx.fillRect(0, 0, this.sceneWidth, wallBottomPx);
      const floorGrad = ctx.createLinearGradient(0, wallBottomPx, 0, floorBottomPx);
      floorGrad.addColorStop(0, COLORS.floorTop);
      floorGrad.addColorStop(1, COLORS.floorBottom);
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, wallBottomPx, this.sceneWidth, this.sceneHeight - wallBottomPx);
    }

    drawFrame(ctx) {
      const left = this.viewOffsetX;
      const top = this.viewOffsetY;
      const width = WORLD_WIDTH * this.viewScale;
      const height = WORLD_HEIGHT * this.viewScale;
      ctx.save();
      ctx.strokeStyle = 'rgba(60, 42, 24, 0.18)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(left + 0.75, top + 0.75, Math.max(0, width - 1.5), Math.max(0, height - 1.5));
      ctx.restore();
    }

    buildRoundRectPath(ctx, x, y, w, h, r) {
      const radius = Math.max(0, Math.min(r, w / 2, h / 2));
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + w - radius, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
      ctx.lineTo(x + w, y + h - radius);
      ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
      ctx.lineTo(x + radius, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.closePath();
    }

    fillRoundRect(ctx, x, y, w, h, r, fillStyle) {
      ctx.fillStyle = fillStyle;
      this.buildRoundRectPath(ctx, x, y, w, h, r);
      ctx.fill();
    }

    strokeRoundRect(ctx, x, y, w, h, r, strokeStyle, lineWidth) {
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      this.buildRoundRectPath(ctx, x, y, w, h, r);
      ctx.stroke();
    }

    drawWall(ctx) {
      const wallGrad = ctx.createLinearGradient(0, 0, 0, WALL_BOTTOM);
      wallGrad.addColorStop(0, COLORS.wallTop);
      wallGrad.addColorStop(1, COLORS.wallBottom);
      ctx.fillStyle = wallGrad;
      ctx.fillRect(0, 0, WORLD_WIDTH, WALL_BOTTOM);

      const glow = ctx.createRadialGradient(500, 0, 30, 500, 0, 520);
      glow.addColorStop(0, 'rgba(255, 255, 255, 0.5)');
      glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, WORLD_WIDTH, WALL_BOTTOM);

      ctx.fillStyle = COLORS.wallTrim;
      ctx.fillRect(0, WALL_BOTTOM - 10, WORLD_WIDTH, 10);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.fillRect(0, WALL_BOTTOM - 10, WORLD_WIDTH, 2);
      ctx.fillStyle = 'rgba(60, 42, 24, 0.12)';
      ctx.fillRect(0, WALL_BOTTOM - 2, WORLD_WIDTH, 2);

      this.drawWhiteboard(ctx, 70, 30, 236, 104);
      this.drawPennants(ctx);
      this.drawPoster(ctx, 738, 44, 92, 82);
      this.drawClock(ctx, 930, 80, 30);
    }

    drawWhiteboard(ctx, x, y, w, h) {
      this.fillRoundRect(ctx, x, y, w, h, 12, '#c9b18d');
      this.fillRoundRect(ctx, x + 7, y + 7, w - 14, h - 14, 6, '#fffdf8');
      ctx.save();
      ctx.strokeStyle = 'rgba(110, 104, 121, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + 22, y + 26);
      ctx.lineTo(x + 104, y + 26);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(110, 104, 121, 0.32)';
      ctx.beginPath();
      ctx.moveTo(x + 22, y + 40);
      ctx.lineTo(x + 160, y + 40);
      ctx.moveTo(x + 22, y + 50);
      ctx.lineTo(x + 132, y + 50);
      ctx.stroke();

      const boxColors = [COLORS.waiting, COLORS.working, COLORS.ready];
      for (let i = 0; i < 3; i++) {
        const bx = x + 26 + i * 62;
        const by = y + 62;
        this.fillRoundRect(ctx, bx, by, 44, 20, 5, boxColors[i]);
        if (i < 2) {
          ctx.strokeStyle = 'rgba(60, 42, 24, 0.4)';
          ctx.beginPath();
          ctx.moveTo(bx + 46, by + 10);
          ctx.lineTo(bx + 60, by + 10);
          ctx.stroke();
        }
      }
      this.fillRoundRect(ctx, x + w - 58, y + 20, 22, 22, 3, '#ffe08a');
      this.fillRoundRect(ctx, x + w - 32, y + 34, 20, 20, 3, '#ffc7d1');
      ctx.restore();

      this.fillRoundRect(ctx, x + 16, y + h - 4, w - 32, 9, 4, '#b89a72');
      this.fillRoundRect(ctx, x + 40, y + h - 12, 22, 6, 3, COLORS.accent);
      this.fillRoundRect(ctx, x + 68, y + h - 12, 22, 6, 3, COLORS.working);
      ctx.fillStyle = COLORS.ready;
      ctx.beginPath();
      ctx.arc(x + 108, y + h - 9, 4, 0, TAU);
      ctx.fill();
    }

    pointOnQuadratic(x0, y0, cx, cy, x1, y1, t) {
      const inv = 1 - t;
      return {
        x: inv * inv * x0 + 2 * inv * t * cx + t * t * x1,
        y: inv * inv * y0 + 2 * inv * t * cy + t * t * y1
      };
    }

    drawPennants(ctx) {
      const flagColors = ['#5b6ee1', '#2a9d8f', '#e8663a', '#8e5bd9', '#d94f7a'];
      const x0 = 336;
      const y0 = 44;
      const cx = 502;
      const cy = 88;
      const x1 = 668;
      const y1 = 44;
      ctx.save();
      ctx.strokeStyle = 'rgba(110, 84, 52, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x0 - 10, y0 - 2);
      ctx.quadraticCurveTo(cx, cy, x1 + 10, y1 - 2);
      ctx.stroke();
      const flagCount = 9;
      for (let i = 0; i < flagCount; i++) {
        const t0 = 0.06 + (i / flagCount) * 0.88;
        const t1 = t0 + 0.055;
        const p0 = this.pointOnQuadratic(x0, y0, cx, cy, x1, y1, t0);
        const p1 = this.pointOnQuadratic(x0, y0, cx, cy, x1, y1, t1);
        const midX = (p0.x + p1.x) / 2;
        const midY = (p0.y + p1.y) / 2;
        ctx.fillStyle = flagColors[i % flagColors.length];
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y + 1);
        ctx.lineTo(p1.x, p1.y + 1);
        ctx.lineTo(midX, midY + 17);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    drawPoster(ctx, x, y, w, h) {
      this.fillRoundRect(ctx, x, y, w, h, 8, '#fffdf8');
      this.strokeRoundRect(ctx, x, y, w, h, 8, '#d8c8b0', 2);
      const barColors = ['#5b6ee1', '#2a9d8f', '#e8663a', '#8e5bd9', '#d94f7a'];
      const barHeights = [16, 25, 13, 31, 20];
      for (let i = 0; i < 5; i++) {
        const barX = x + 14 + i * 14;
        const barH = barHeights[i];
        this.fillRoundRect(ctx, barX, y + h - 16 - barH, 9, barH, 3, barColors[i]);
      }
      ctx.fillStyle = 'rgba(110, 104, 121, 0.55)';
      ctx.fillRect(x + 14, y + 12, 40, 4);
    }

    drawClock(ctx, cx, cy, radius) {
      ctx.save();
      ctx.fillStyle = '#fffdf8';
      ctx.strokeStyle = '#c9b18d';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, TAU);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#c9b18d';
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * TAU;
        const quarter = i % 3 === 0;
        const distance = radius - (quarter ? 11 : 8);
        ctx.globalAlpha = quarter ? 0.85 : 0.45;
        ctx.beginPath();
        ctx.arc(
          cx + Math.cos(angle) * distance,
          cy + Math.sin(angle) * distance,
          quarter ? 2 : 1.1,
          0,
          TAU
        );
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.strokeStyle = '#2d2a3d';
      ctx.lineCap = 'round';
      const hourAngle = -Math.PI / 2 + (10 / 12) * TAU;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(hourAngle) * radius * 0.44, cy + Math.sin(hourAngle) * radius * 0.44);
      ctx.stroke();
      const minuteAngle = -Math.PI / 2 + (10 / 60) * TAU;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(minuteAngle) * radius * 0.66, cy + Math.sin(minuteAngle) * radius * 0.66);
      ctx.stroke();
      if (!this.reducedMotion) {
        const secondAngle = -Math.PI / 2 + ((this.elapsed % 60) / 60) * TAU;
        ctx.strokeStyle = COLORS.accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx - Math.cos(secondAngle) * 5, cy - Math.sin(secondAngle) * 5);
        ctx.lineTo(cx + Math.cos(secondAngle) * radius * 0.78, cy + Math.sin(secondAngle) * radius * 0.78);
        ctx.stroke();
      }
      ctx.fillStyle = COLORS.accent;
      ctx.beginPath();
      ctx.arc(cx, cy, 3, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    drawFloor(ctx) {
      const floorGrad = ctx.createLinearGradient(0, WALL_BOTTOM, 0, WORLD_HEIGHT);
      floorGrad.addColorStop(0, COLORS.floorTop);
      floorGrad.addColorStop(1, COLORS.floorBottom);
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, WALL_BOTTOM, WORLD_WIDTH, WORLD_HEIGHT - WALL_BOTTOM);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, WALL_BOTTOM, WORLD_WIDTH, WORLD_HEIGHT - WALL_BOTTOM);
      ctx.clip();
      ctx.strokeStyle = 'rgba(110, 84, 52, 0.09)';
      ctx.lineWidth = 1.5;
      for (let k = -3; k <= 13; k++) {
        const topX = k * 100;
        ctx.beginPath();
        ctx.moveTo(topX, WALL_BOTTOM);
        ctx.lineTo(topX + 260, WORLD_HEIGHT);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(topX, WALL_BOTTOM);
        ctx.lineTo(topX - 260, WORLD_HEIGHT);
        ctx.stroke();
      }
      const wallShadow = ctx.createLinearGradient(0, WALL_BOTTOM, 0, WALL_BOTTOM + 42);
      wallShadow.addColorStop(0, 'rgba(60, 42, 24, 0.12)');
      wallShadow.addColorStop(1, 'rgba(60, 42, 24, 0)');
      ctx.fillStyle = wallShadow;
      ctx.fillRect(0, WALL_BOTTOM, WORLD_WIDTH, 42);
      ctx.restore();
    }

    drawPlant(ctx, x, y, scale) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      ctx.fillStyle = 'rgba(60, 42, 24, 0.16)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, 6, 0, 0, TAU);
      ctx.fill();

      const leafAngles = [-1.15, -0.6, 0, 0.55, 1.1];
      const leafColors = ['#2f7a58', '#3f8f6b', '#57a77c', '#3f8f6b', '#2f7a58'];
      for (let i = 0; i < leafAngles.length; i++) {
        ctx.save();
        ctx.translate(0, -28);
        ctx.rotate(leafAngles[i]);
        ctx.fillStyle = leafColors[i];
        ctx.beginPath();
        ctx.ellipse(0, -20, 7.5, 21, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }

      const potGrad = ctx.createLinearGradient(0, -28, 0, 0);
      potGrad.addColorStop(0, '#c97a52');
      potGrad.addColorStop(1, '#a85c38');
      this.fillRoundRect(ctx, -15, -26, 30, 26, 6, potGrad);
      this.fillRoundRect(ctx, -18, -31, 36, 8, 4, '#b86a44');
      ctx.restore();
    }

    drawCoffeeCorner(ctx) {
      const reduced = this.reducedMotion;
      const time = reduced ? 0 : this.elapsed;

      ctx.fillStyle = 'rgba(60, 42, 24, 0.14)';
      ctx.beginPath();
      ctx.ellipse(946, 498, 52, 10, 0, 0, TAU);
      ctx.fill();

      const bodyGrad = ctx.createLinearGradient(0, 448, 0, 496);
      bodyGrad.addColorStop(0, '#c99867');
      bodyGrad.addColorStop(1, '#a87a4c');
      this.fillRoundRect(ctx, 904, 448, 84, 48, 8, bodyGrad);
      ctx.fillStyle = 'rgba(60, 42, 24, 0.16)';
      ctx.fillRect(945, 452, 2, 40);
      ctx.fillStyle = '#f1e2cc';
      ctx.beginPath();
      ctx.arc(935, 472, 3, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(957, 472, 3, 0, TAU);
      ctx.fill();

      const slabGrad = ctx.createLinearGradient(0, 438, 0, 452);
      slabGrad.addColorStop(0, COLORS.woodLight);
      slabGrad.addColorStop(1, COLORS.woodTop);
      this.fillRoundRect(ctx, 898, 438, 94, 14, 6, slabGrad);
      this.strokeRoundRect(ctx, 898, 438, 94, 14, 6, 'rgba(110, 64, 28, 0.3)', 1.2);

      this.fillRoundRect(ctx, 922, 392, 46, 46, 8, '#3a3648');
      this.fillRoundRect(ctx, 928, 398, 16, 30, 4, '#4b4760');
      const lightOn = reduced || Math.sin(time * 4.2) > -0.2;
      ctx.fillStyle = lightOn ? '#ff7a59' : '#8a4a3e';
      ctx.beginPath();
      ctx.arc(936, 405, 2.6, 0, TAU);
      ctx.fill();
      this.fillRoundRect(ctx, 950, 406, 12, 7, 2, '#2b2838');
      this.fillRoundRect(ctx, 944, 432, 22, 6, 2, '#2b2838');

      this.fillRoundRect(ctx, 949, 419, 14, 14, 3, '#fffdf8');
      ctx.fillStyle = COLORS.accent;
      ctx.fillRect(950, 424, 12, 3);

      for (let i = 0; i < 3; i++) {
        let rise = 0.35 + i * 0.18;
        let alpha = 0.28;
        let radius = 3.5;
        if (!reduced) {
          const phaseValue = (time * 0.55 + i * 0.34) % 1;
          rise = phaseValue;
          alpha = (1 - phaseValue) * 0.4;
          radius = 3 + phaseValue * 5;
        }
        const steamX = 955 + Math.sin(time * 2 + i * 2.1) * 4;
        const steamY = 400 - rise * 34;
        ctx.fillStyle = 'rgba(255, 255, 255, ' + alpha.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(steamX, steamY, radius, 0, TAU);
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(60, 42, 24, 0.16)';
      ctx.beginPath();
      ctx.ellipse(850, 582, 42, 9, 0, 0, TAU);
      ctx.fill();
      this.fillRoundRect(ctx, 845, 548, 10, 28, 3, COLORS.woodSide);
      ctx.fillStyle = COLORS.woodEdge;
      ctx.beginPath();
      ctx.ellipse(850, 578, 26, 7, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = COLORS.woodSide;
      ctx.beginPath();
      ctx.ellipse(850, 543, 48, 18, 0, 0, TAU);
      ctx.fill();
      const topGrad = ctx.createLinearGradient(0, 524, 0, 556);
      topGrad.addColorStop(0, COLORS.woodLight);
      topGrad.addColorStop(1, COLORS.woodTop);
      ctx.fillStyle = topGrad;
      ctx.beginPath();
      ctx.ellipse(850, 540, 46, 15, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(850, 538, 32, 9, 0, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();

      this.fillRoundRect(ctx, 858, 530, 13, 12, 3, '#fffdf8');
      ctx.fillStyle = COLORS.working;
      ctx.fillRect(859, 535, 11, 3);
      ctx.strokeStyle = '#fffdf8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(873, 536, 4, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();

      ctx.fillStyle = 'rgba(60, 42, 24, 0.14)';
      ctx.beginPath();
      ctx.ellipse(898, 590, 17, 5, 0, 0, TAU);
      ctx.fill();
      this.fillRoundRect(ctx, 894, 566, 8, 22, 3, COLORS.woodSide);
      ctx.fillStyle = COLORS.woodEdge;
      ctx.beginPath();
      ctx.ellipse(898, 588, 15, 5, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#c98d5b';
      ctx.beginPath();
      ctx.ellipse(898, 563, 17, 8, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = COLORS.woodSide;
      ctx.lineWidth = 2;
      ctx.stroke();

      this.drawPlant(ctx, 956, 620, 0.95);
    }

    drawEntities(ctx) {
      const items = [];
      for (let i = 0; i < this.agentIds.length; i++) {
        const agent = this.agents[this.agentIds[i]];
        items.push({ sortY: agent.deskY, drawAgent: false, agent: agent });
        if (agent.mode !== 'sitting') {
          items.push({ sortY: agent.y, drawAgent: true, agent: agent });
        }
      }
      items.sort(function (first, second) {
        return first.sortY - second.sortY;
      });
      for (let i = 0; i < items.length; i++) {
        if (items[i].drawAgent) {
          this.drawStandingAgent(ctx, items[i].agent);
        } else {
          this.drawDesk(ctx, items[i].agent);
        }
      }
    }

    drawDesk(ctx, agent) {
      const hovered = this.hoverAgentId === agent.id;
      const active = this.activeAgentId === agent.id;
      const lift = hovered ? -4 : 0;
      const isSitting = agent.mode === 'sitting';

      ctx.save();
      ctx.translate(agent.deskX, agent.deskY + lift);

      ctx.fillStyle = 'rgba(60, 42, 24, 0.15)';
      ctx.beginPath();
      ctx.ellipse(0, 38, 86, 15, 0, 0, TAU);
      ctx.fill();

      if (isSitting) {
        this.fillRoundRect(ctx, -10, -72, 50, 62, 14, '#413d57');
        this.fillRoundRect(ctx, -6, -68, 42, 50, 11, '#514c6c');
        this.drawAgentFigure(
          ctx,
          agent,
          agent.x - agent.deskX,
          agent.y - (agent.deskY + lift),
          true
        );
      }

      this.fillRoundRect(ctx, -66, 16, 12, 24, 4, COLORS.woodEdge);
      this.fillRoundRect(ctx, 54, 16, 12, 24, 4, COLORS.woodEdge);
      this.fillRoundRect(ctx, -74, 4, 148, 18, 8, COLORS.woodSide);

      const tableGrad = ctx.createLinearGradient(0, -28, 0, 12);
      tableGrad.addColorStop(0, COLORS.woodLight);
      tableGrad.addColorStop(0.45, COLORS.woodTop);
      tableGrad.addColorStop(1, COLORS.woodMid);
      ctx.save();
      if (hovered || active) {
        ctx.shadowColor = 'rgba(232, 102, 58, ' + (hovered ? '0.45' : '0.3') + ')';
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 4;
      }
      this.fillRoundRect(ctx, -74, -28, 148, 42, 10, tableGrad);
      ctx.restore();
      ctx.strokeStyle = hovered
        ? 'rgba(232, 102, 58, 0.85)'
        : (active ? COLORS.accent : 'rgba(110, 64, 28, 0.35)');
      ctx.lineWidth = hovered || active ? 2.4 : 1.5;
      this.buildRoundRectPath(ctx, -74, -28, 148, 42, 10);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-62, -22);
      ctx.lineTo(62, -22);
      ctx.stroke();

      this.drawMonitor(ctx, agent);
      this.drawKeyboard(ctx, agent);
      this.drawMug(ctx, agent);
      this.drawDeskLabel(ctx, agent, hovered, active);

      ctx.restore();
    }

    drawMonitor(ctx, agent) {
      const reduced = this.reducedMotion;
      const time = reduced ? 0 : this.elapsed;
      const isWorking = agent.state === 'working';
      const isReady = agent.state === 'ready';

      this.fillRoundRect(ctx, -45, -28, 22, 5, 2, '#2f2c3e');
      this.fillRoundRect(ctx, -36, -34, 4, 8, 1, '#2f2c3e');

      if (isWorking || isReady) {
        const pulse = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(time * 5.3 + agent.phase);
        let glowColor = '';
        if (isWorking) {
          glowColor = 'rgba(63, 124, 224, ' + (0.16 + 0.22 * pulse).toFixed(3) + ')';
        } else {
          glowColor = 'rgba(47, 158, 104, ' + (0.12 + 0.16 * pulse).toFixed(3) + ')';
        }
        ctx.save();
        ctx.fillStyle = glowColor;
        ctx.beginPath();
        ctx.ellipse(-34, -48, 40, 28, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }

      this.fillRoundRect(ctx, -58, -64, 48, 32, 6, COLORS.monitorFrame);
      this.strokeRoundRect(ctx, -58, -64, 48, 32, 6, COLORS.monitorInner, 3);

      let screenColor = COLORS.screenWaiting;
      let glow = '';
      let glowBlur = 0;
      if (isWorking) {
        const pulse = reduced ? 0.6 : 0.5 + 0.5 * Math.sin(time * 5.3 + agent.phase);
        screenColor = agent.style.color;
        glow = 'rgba(63, 124, 224, ' + (0.45 + 0.45 * pulse).toFixed(3) + ')';
        glowBlur = 10 + 6 * pulse;
      } else if (isReady) {
        const pulse = reduced ? 0.6 : 0.5 + 0.5 * Math.sin(time * 2.8 + agent.phase);
        screenColor = COLORS.screenReady;
        glow = 'rgba(47, 158, 104, ' + (0.35 + 0.35 * pulse).toFixed(3) + ')';
        glowBlur = 8 + 5 * pulse;
      }
      ctx.save();
      if (glow) {
        ctx.shadowColor = glow;
        ctx.shadowBlur = glowBlur;
      }
      this.fillRoundRect(ctx, -53, -59, 38, 22, 3, screenColor);
      ctx.restore();

      if (isWorking) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        for (let i = 0; i < 3; i++) {
          let lineWidth = 14 + i * 4;
          if (!reduced) {
            lineWidth = 8 + 14 * (0.5 + 0.5 * Math.sin(time * 7 + i * 1.9 + agent.phase));
          }
          ctx.fillRect(-49, -55 + i * 6, lineWidth, 2);
        }
      }
    }

    drawKeyboard(ctx, agent) {
      const reduced = this.reducedMotion;
      const time = reduced ? 0 : this.elapsed;
      const isWorking = agent.state === 'working';
      this.fillRoundRect(ctx, 0, -21, 52, 13, 4, '#f4eadc');
      ctx.fillStyle = '#cdbca6';
      ctx.fillRect(2, -10, 48, 2);
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 6; col++) {
          let keyColor = '#d9cab4';
          if (isWorking && !reduced) {
            const active = Math.floor((time * 11 + agent.phase * 3) % 13);
            if (row * 6 + col === active) {
              keyColor = 'rgba(63, 124, 224, 0.85)';
            }
          }
          ctx.fillStyle = keyColor;
          ctx.fillRect(4 + col * 8, -19 + row * 5, 5, 3);
        }
      }
    }

    drawMug(ctx, agent) {
      this.fillRoundRect(ctx, 56, -24, 13, 13, 3, '#fffdf8');
      this.strokeRoundRect(ctx, 56, -24, 13, 13, 3, 'rgba(110, 64, 28, 0.35)', 1.2);
      ctx.fillStyle = agent.style.color;
      ctx.fillRect(57, -19, 11, 3);
      ctx.strokeStyle = '#fffdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(70, -18, 3.5, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();
    }

    drawDeskLabel(ctx, agent, hovered, active) {
      const reduced = this.reducedMotion;
      const time = reduced ? 0 : this.elapsed;
      const offset = agent.phase;
      const isWorking = agent.state === 'working';
      const isReady = agent.state === 'ready';
      let bg = COLORS.surface;
      let border = COLORS.line;
      let dotColor = COLORS.waiting;
      let stateColor = COLORS.muted;
      if (isWorking) {
        bg = COLORS.workingBg;
        border = 'rgba(63, 124, 224, 0.6)';
        dotColor = COLORS.working;
        stateColor = COLORS.workingState;
      } else if (isReady) {
        bg = COLORS.readyBg;
        border = 'rgba(47, 158, 104, 0.6)';
        dotColor = COLORS.ready;
        stateColor = COLORS.readyState;
      }
      const highlight = hovered || active;

      if (highlight) {
        this.strokeRoundRect(
          ctx,
          -LABEL_WIDTH / 2 - 4,
          LABEL_TOP - 4,
          LABEL_WIDTH + 8,
          LABEL_HEIGHT + 8,
          17,
          'rgba(232, 102, 58, 0.22)',
          4
        );
      }

      if (isWorking && !reduced) {
        const haloValue = time / 1.7 + offset;
        const haloFrac = haloValue - Math.floor(haloValue);
        const grow = haloFrac * 5;
        const haloAlpha = (1 - haloFrac) * 0.6;
        ctx.save();
        ctx.strokeStyle = 'rgba(63, 124, 224, ' + haloAlpha.toFixed(3) + ')';
        ctx.lineWidth = 2;
        this.buildRoundRectPath(
          ctx,
          -LABEL_WIDTH / 2 - 2 - grow,
          LABEL_TOP - 2 - grow,
          LABEL_WIDTH + 4 + grow * 2,
          LABEL_HEIGHT + 4 + grow * 2,
          15 + grow * 0.8
        );
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.shadowColor = 'rgba(60, 42, 24, 0.18)';
      ctx.shadowBlur = hovered ? 16 : 10;
      ctx.shadowOffsetY = hovered ? 7 : 4;
      this.fillRoundRect(ctx, -LABEL_WIDTH / 2, LABEL_TOP, LABEL_WIDTH, LABEL_HEIGHT, 14, bg);
      ctx.restore();
      this.strokeRoundRect(
        ctx,
        -LABEL_WIDTH / 2,
        LABEL_TOP,
        LABEL_WIDTH,
        LABEL_HEIGHT,
        14,
        highlight ? COLORS.accent : border,
        highlight ? 2.4 : 1.6
      );

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = COLORS.ink;
      ctx.font = '700 13.5px ' + FONT_FAMILY;
      ctx.fillText(agent.number + ' ' + agent.name, 0, LABEL_TOP + 15);
      ctx.fillStyle = COLORS.muted;
      ctx.font = '600 10.5px ' + FONT_FAMILY;
      ctx.fillText(agent.role, 0, LABEL_TOP + 30);

      const stateText = String(agent.stateLabel || agent.state).toUpperCase();
      ctx.font = '700 9.5px ' + FONT_FAMILY;
      const textWidth = ctx.measureText(stateText).width;
      const gap = 5;
      const dotRadius = 4;
      const totalWidth = dotRadius * 2 + gap + textWidth;
      const startX = -totalWidth / 2;
      const rowY = LABEL_TOP + 44;
      const dotX = startX + dotRadius;

      ctx.save();
      if (isWorking) {
        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(dotX, rowY, dotRadius, 0, TAU);
        ctx.fill();
        if (!reduced) {
          const rippleValue = time / 1.5 + offset;
          const ripple = rippleValue - Math.floor(rippleValue);
          ctx.strokeStyle = 'rgba(63, 124, 224, ' + ((1 - ripple) * 0.65).toFixed(3) + ')';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(dotX, rowY, dotRadius + 1 + ripple * 5, 0, TAU);
          ctx.stroke();
        }
      } else if (isReady) {
        ctx.shadowColor = 'rgba(47, 158, 104, 0.85)';
        ctx.shadowBlur = reduced
          ? 6
          : 6 + 5 * (0.5 + 0.5 * Math.sin(time * 2.6 + offset));
        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(dotX, rowY, dotRadius, 0, TAU);
        ctx.fill();
      } else {
        const breathe = reduced ? 1 : 0.65 + 0.35 * Math.sin(time * 1.7 + offset);
        ctx.globalAlpha = breathe;
        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(dotX, rowY, dotRadius, 0, TAU);
        ctx.fill();
      }
      ctx.restore();

      ctx.fillStyle = stateColor;
      ctx.font = '700 9.5px ' + FONT_FAMILY;
      ctx.textAlign = 'left';
      ctx.fillText(stateText, startX + dotRadius * 2 + gap, rowY + 0.5);
      ctx.textAlign = 'center';
    }

    drawLimb(ctx, x1, y1, x2, y2, width, color) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const length = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx) - Math.PI / 2;
      ctx.save();
      ctx.translate(x1, y1);
      ctx.rotate(angle);
      this.fillRoundRect(ctx, -width / 2, 0, width, length, width / 2, color);
      ctx.restore();
    }

    drawAgentFigure(ctx, agent, px, py, sitting) {
      const style = agent.style;
      const reduced = this.reducedMotion;
      const time = reduced ? 0 : this.elapsed;
      const walking = !sitting && agent.mode === 'walk';
      let bob = 0;
      if (walking) {
        bob = -Math.abs(Math.sin(agent.stepPhase)) * 2.5;
      } else if (sitting) {
        bob = reduced ? 0 : Math.sin(time * 8 + agent.phase) * 1.1;
      } else {
        bob = reduced ? 0 : Math.sin(time * 1.9 + agent.phase) * 1.5;
      }
      const swing = walking ? Math.sin(agent.stepPhase) : 0;

      ctx.save();
      ctx.translate(px, py);
      if (!sitting) {
        ctx.fillStyle = 'rgba(60, 42, 24, 0.18)';
        ctx.beginPath();
        ctx.ellipse(0, 1, 22, 6.5, 0, 0, TAU);
        ctx.fill();
      }
      ctx.scale(agent.facing >= 0 ? 1 : -1, 1);

      if (!sitting) {
        this.drawLimb(ctx, -8, -24, -8 - swing * 5, -3, 10, COLORS.trousers);
        this.drawLimb(ctx, 8, -24, 8 + swing * 5, -3, 10, COLORS.trousers);
        ctx.fillStyle = COLORS.shoe;
        ctx.beginPath();
        ctx.ellipse(-8 - swing * 5 + 1.5, -1, 6, 3.2, 0, 0, TAU);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(8 + swing * 5 + 1.5, -1, 6, 3.2, 0, 0, TAU);
        ctx.fill();

        this.drawLimb(ctx, -22, -53 + bob, -27 - swing * 4, -27 + bob, 9, style.strong);
        this.drawLimb(ctx, 22, -53 + bob, 27 + swing * 4, -27 + bob, 9, style.strong);
        ctx.fillStyle = style.skin;
        ctx.beginPath();
        ctx.arc(-27 - swing * 4, -25 + bob, 4.2, 0, TAU);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(27 + swing * 4, -25 + bob, 4.2, 0, TAU);
        ctx.fill();
      }

      this.fillRoundRect(ctx, -6, -68 + bob, 12, 10, 4, style.skin);

      const torsoGrad = ctx.createLinearGradient(0, -62 + bob, 0, -18 + bob);
      torsoGrad.addColorStop(0, style.color);
      torsoGrad.addColorStop(1, style.strong);
      this.fillRoundRect(ctx, -24, -62 + bob, 48, 44, 16, torsoGrad);

      ctx.fillStyle = style.skin;
      ctx.beginPath();
      ctx.moveTo(-6, -62 + bob);
      ctx.lineTo(0, -55 + bob);
      ctx.lineTo(6, -62 + bob);
      ctx.closePath();
      ctx.fill();

      this.fillRoundRect(ctx, 9, -48 + bob, 10, 13, 3, 'rgba(255, 255, 255, 0.9)');
      ctx.fillStyle = style.strong;
      ctx.fillRect(11, -43 + bob, 6, 2.5);

      if (sitting) {
        const typing = reduced ? 0 : Math.sin(time * 11 + agent.phase) * 2.2;
        this.drawLimb(ctx, -21, -50 + bob, -14, -28 + bob + typing, 9, style.strong);
        this.drawLimb(ctx, 21, -50 + bob, 14, -28 + bob - typing, 9, style.strong);
        ctx.fillStyle = style.skin;
        ctx.beginPath();
        ctx.arc(-14, -27 + bob + typing, 4, 0, TAU);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(14, -27 + bob - typing, 4, 0, TAU);
        ctx.fill();
      }

      const headY = -79 + bob;
      ctx.fillStyle = style.skin;
      ctx.beginPath();
      ctx.arc(0, headY, 17, 0, TAU);
      ctx.fill();

      ctx.fillStyle = style.hair;
      ctx.beginPath();
      ctx.arc(0, headY, 17.6, Math.PI * 0.97, Math.PI * 2.03);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(4.5, headY - 9, 14.5, 7.2, 0.12, 0, TAU);
      ctx.fill();

      const blink = !reduced && ((time + agent.phase * 1.7) % 4.3) > 4.14;
      if (blink) {
        ctx.strokeStyle = '#3b3345';
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-8, headY + 1);
        ctx.lineTo(-4, headY + 1);
        ctx.moveTo(4, headY + 1);
        ctx.lineTo(8, headY + 1);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#3b3345';
        ctx.beginPath();
        ctx.arc(-6, headY + 1, 2.1, 0, TAU);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(6, headY + 1, 2.1, 0, TAU);
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(232, 102, 90, 0.16)';
      ctx.beginPath();
      ctx.arc(-10, headY + 7, 3.4, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(10, headY + 7, 3.4, 0, TAU);
      ctx.fill();

      ctx.strokeStyle = '#3b3345';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, headY + 5, 5.2, Math.PI * 0.18, Math.PI * 0.82);
      ctx.stroke();

      this.drawAgentAccessory(ctx, agent, headY);
      ctx.restore();
    }

    drawAgentAccessory(ctx, agent, headY) {
      if (agent.id === 'orquestador') {
        ctx.strokeStyle = '#2d2a3d';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, headY - 1, 19, Math.PI * 1.08, Math.PI * 1.92);
        ctx.stroke();
        this.fillRoundRect(ctx, -23, headY - 5, 7, 12, 3, '#2d2a3d');
        ctx.beginPath();
        ctx.moveTo(19, headY + 2);
        ctx.quadraticCurveTo(19, headY + 12, 10, headY + 12);
        ctx.stroke();
        ctx.fillStyle = '#2d2a3d';
        ctx.beginPath();
        ctx.arc(9, headY + 12, 2.4, 0, TAU);
        ctx.fill();
        return;
      }
      if (agent.id === 'arquitecto') {
        ctx.strokeStyle = '#3b3345';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(-6, headY + 1, 5.2, 0, TAU);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(6, headY + 1, 5.2, 0, TAU);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-0.8, headY + 1);
        ctx.lineTo(0.8, headY + 1);
        ctx.stroke();
        return;
      }
      if (agent.id === 'implementador') {
        this.fillRoundRect(ctx, 1, headY - 12, 21, 5.5, 2.6, '#232024');
        return;
      }
      if (agent.id === 'qa') {
        ctx.fillStyle = agent.style.hair;
        ctx.beginPath();
        ctx.arc(-10, headY - 15, 6, 0, TAU);
        ctx.fill();
        return;
      }
      if (agent.id === 'marketer') {
        ctx.fillStyle = COLORS.accent;
        ctx.beginPath();
        ctx.arc(15.5, headY + 6, 2.3, 0, TAU);
        ctx.fill();
      }
    }

    drawReadyBadge(ctx, x, y, phase) {
      const reduced = this.reducedMotion;
      let scale = 1;
      if (!reduced) {
        scale = 1 + 0.07 * Math.sin(this.elapsed * 3 + phase);
      }
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.fillStyle = COLORS.ready;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 8.5, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-3.6, 0.2);
      ctx.lineTo(-0.8, 3);
      ctx.lineTo(4, -2.6);
      ctx.stroke();
      ctx.restore();
    }

    drawStandingAgent(ctx, agent) {
      const hovered = this.hoverAgentId === agent.id;
      const active = this.activeAgentId === agent.id;
      if (hovered || active) {
        ctx.save();
        ctx.fillStyle = hovered ? 'rgba(232, 102, 58, 0.12)' : 'rgba(232, 102, 58, 0.08)';
        ctx.beginPath();
        ctx.ellipse(agent.x, agent.y + 2, 30, 11, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = hovered ? 'rgba(232, 102, 58, 0.8)' : 'rgba(232, 102, 58, 0.45)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
      this.drawAgentFigure(ctx, agent, agent.x, agent.y, false);
      if (agent.state === 'ready') {
        this.drawReadyBadge(ctx, agent.x + 22, agent.y - 68, agent.phase);
      }
    }

    drawAgentBubbles(ctx) {
      for (let i = 0; i < this.agentIds.length; i++) {
        const agent = this.agents[this.agentIds[i]];
        const headTop = agent.y - 96;
        if (this.hoverAgentId === agent.id) {
          this.drawNameTag(ctx, agent, headTop - 14);
          continue;
        }
        if (agent.bubble === 'coffee') {
          this.drawBubble(ctx, agent.x, headTop - 16, 'coffee', agent.phase);
        } else if (agent.bubble === 'check') {
          this.drawBubble(ctx, agent.x, headTop - 16, 'check', agent.phase);
        }
      }
    }

    drawNameTag(ctx, agent, tipY) {
      const reduced = this.reducedMotion;
      const bob = reduced ? 0 : Math.sin(this.elapsed * 3 + agent.phase) * 2;
      const tip = tipY + bob;
      const text = agent.number + ' ' + agent.name;
      ctx.save();
      ctx.font = '700 11.5px ' + FONT_FAMILY;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const textWidth = ctx.measureText(text).width;
      const width = textWidth + 24;
      const height = 26;
      let cx = agent.x;
      const minX = width / 2 + 8;
      const maxX = WORLD_WIDTH - width / 2 - 8;
      if (cx < minX) {
        cx = minX;
      }
      if (cx > maxX) {
        cx = maxX;
      }
      const left = cx - width / 2;
      const top = tip - 7 - height;
      ctx.fillStyle = COLORS.accent;
      ctx.beginPath();
      ctx.moveTo(cx - 6, top + height - 1);
      ctx.lineTo(cx, tip);
      ctx.lineTo(cx + 6, top + height - 1);
      ctx.closePath();
      ctx.fill();
      ctx.shadowColor = 'rgba(60, 42, 24, 0.22)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;
      this.fillRoundRect(ctx, left, top, width, height, 12, COLORS.accent);
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(text, cx, top + height / 2 + 0.5);
      ctx.restore();
    }

    drawBubble(ctx, x, tipY, icon, phase) {
      const reduced = this.reducedMotion;
      const bob = reduced ? 0 : Math.sin(this.elapsed * 2.4 + phase) * 2;
      const tip = tipY + bob;
      const width = 38;
      const height = 32;
      let cx = x;
      const minX = width / 2 + 8;
      const maxX = WORLD_WIDTH - width / 2 - 8;
      if (cx < minX) {
        cx = minX;
      }
      if (cx > maxX) {
        cx = maxX;
      }
      const left = cx - width / 2;
      const top = tip - 7 - height;
      const isCoffee = icon === 'coffee';
      const bg = isCoffee ? '#fffdf8' : '#f6fdf9';
      const border = isCoffee ? '#c9b18d' : 'rgba(47, 158, 104, 0.7)';

      ctx.save();
      ctx.shadowColor = 'rgba(60, 42, 24, 0.2)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;
      this.fillRoundRect(ctx, left, top, width, height, 14, bg);
      ctx.restore();

      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(cx - 6, top + height - 1);
      ctx.lineTo(cx, tip);
      ctx.lineTo(cx + 6, top + height - 1);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = border;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - 6, top + height);
      ctx.lineTo(cx, tip);
      ctx.lineTo(cx + 6, top + height);
      ctx.stroke();
      this.strokeRoundRect(ctx, left, top, width, height, 14, border, 1.6);

      const ix = cx;
      const iy = top + height / 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (isCoffee) {
        ctx.strokeStyle = '#b58b62';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(ix - 4, iy - 4);
        ctx.lineTo(ix - 4, iy - 7);
        ctx.moveTo(ix + 1, iy - 4);
        ctx.lineTo(ix + 1, iy - 7);
        ctx.stroke();
        this.fillRoundRect(ctx, ix - 8, iy - 4, 12, 11, 3, '#fff3e4');
        ctx.strokeStyle = '#8a5f3a';
        ctx.lineWidth = 1.6;
        this.buildRoundRectPath(ctx, ix - 8, iy - 4, 12, 11, 3);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(ix + 5.5, iy + 1, 3.2, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ix - 10, iy + 9);
        ctx.lineTo(ix + 6, iy + 9);
        ctx.stroke();
        return;
      }

      ctx.strokeStyle = COLORS.ready;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(ix - 7, iy);
      ctx.lineTo(ix - 2, iy + 5);
      ctx.lineTo(ix + 8, iy - 5);
      ctx.stroke();
    }

    showPanel(agent, templates, stateOptions) {
      if (!this.panelEl) {
        return;
      }
      const templateList = Array.isArray(templates) ? templates.slice() : [];
      const stateList = Array.isArray(stateOptions) ? stateOptions.slice() : [];

      this.panelTemplates = templateList;
      this.currentAgentId = agent.id;

      for (const id of this.agentIds) {
        this.panelEl.classList.remove('side-panel--' + id);
      }
      this.panelEl.classList.add('side-panel--' + agent.id);
      this.panelEl.setAttribute('aria-label', 'Panel de ' + agent.number + ' ' + agent.name);
      this.panelEl.textContent = '';

      const header = this.buildPanelHeader(agent);
      const body = this.buildPanelBody(agent, templateList, stateList);
      this.panelEl.appendChild(header);
      this.panelEl.appendChild(body);
      this.panelEl.hidden = false;
    }

    hidePanel() {
      if (!this.panelEl) {
        return;
      }
      this.panelEl.hidden = true;
      this.panelEl.textContent = '';
      this.currentAgentId = null;
      this.currentGuideText = '';
      this.panelTemplates = [];
      this.elStateSelect = null;
      this.elGuideBtn = null;
      this.elTemplateSelect = null;
      this.elTemplateContent = null;
      this.elRequest = null;
      this.elMicBtn = null;
      this.elVoiceStatus = null;
      this.elBuildBtn = null;
      this.elFeedback = null;
      this.elPreview = null;
    }

    buildPanelHeader(agent) {
      const header = this.createEl('div', ['side-panel__header'], null);

      const avatar = this.createEl('span', ['side-panel__avatar'], agent.number);
      avatar.setAttribute('aria-hidden', 'true');

      const heading = this.createEl('div', ['side-panel__heading'], null);
      heading.appendChild(this.createEl('h2', ['side-panel__title'], agent.number + ' ' + agent.name));
      heading.appendChild(this.createEl('p', ['side-panel__role'], agent.role));

      const closeButton = this.createEl('button', ['side-panel__close'], '×');
      closeButton.type = 'button';
      closeButton.setAttribute('aria-label', 'Cerrar panel');
      closeButton.addEventListener('click', this.handleClosePanel.bind(this));

      header.appendChild(avatar);
      header.appendChild(heading);
      header.appendChild(closeButton);
      return header;
    }

    buildPanelBody(agent, templates, stateOptions) {
      const body = this.createEl('div', ['side-panel__body'], null);
      body.appendChild(this.buildStateSection(agent, stateOptions));
      body.appendChild(this.buildGuideSection(agent));
      body.appendChild(this.buildTemplateSection(templates));
      body.appendChild(this.buildRequestSection());
      body.appendChild(this.buildResultSection());
      return body;
    }

    buildStateSection(agent, stateOptions) {
      const section = this.createEl('div', ['panel-section'], null);
      section.appendChild(this.createEl('h3', ['panel-section__title'], 'Estado'));

      const field = this.createEl('div', ['field'], null);
      const label = this.createEl('label', ['field__label'], 'Estado del agente');
      label.htmlFor = 'agent-state-select';

      const select = this.createEl('select', ['select'], null);
      select.id = 'agent-state-select';
      for (const option of stateOptions) {
        const optionEl = this.createEl('option', null, option.label);
        optionEl.value = option.id;
        select.appendChild(optionEl);
      }
      select.value = agent.state;
      select.addEventListener('change', this.handleStateChange.bind(this));
      this.elStateSelect = select;

      field.appendChild(label);
      field.appendChild(select);
      section.appendChild(field);
      return section;
    }

    buildGuideSection(agent) {
      const section = this.createEl('div', ['panel-section'], null);
      section.appendChild(this.createEl('h3', ['panel-section__title'], 'Guía rápida'));

      const guideText = agent.description + ' ' + agent.instruction;
      section.appendChild(this.createEl('p', ['guide-text'], guideText));

      const tips = [
        'Elegí una plantilla, revisá el Markdown y ajustalo a tu proyecto.',
        'Escribí tu pedido o dictalo con el micrófono.',
        'Escuchá la guía y después armá el prompt para copiarlo.'
      ];
      const list = this.createEl('ul', ['guide-list'], null);
      for (const tip of tips) {
        list.appendChild(this.createEl('li', null, tip));
      }
      section.appendChild(list);
      this.currentGuideText = guideText + ' ' + tips.join(' ');

      const guideButton = this.createEl('button', ['btn', 'btn--secondary'], 'Escuchar guía');
      guideButton.type = 'button';
      guideButton.setAttribute('aria-pressed', 'false');
      guideButton.addEventListener('click', this.handleGuideClick.bind(this));
      this.elGuideBtn = guideButton;
      section.appendChild(guideButton);
      return section;
    }

    buildTemplateSection(templates) {
      const section = this.createEl('div', ['panel-section'], null);
      section.appendChild(this.createEl('h3', ['panel-section__title'], 'Plantilla del proyecto'));

      const selectField = this.createEl('div', ['field'], null);
      const selectLabel = this.createEl('label', ['field__label'], 'Plantilla Markdown');
      selectLabel.htmlFor = 'template-select';

      const select = this.createEl('select', ['select'], null);
      select.id = 'template-select';
      for (const template of templates) {
        const option = this.createEl('option', null, template.name);
        option.value = template.id;
        select.appendChild(option);
      }
      if (templates.length > 0) {
        select.value = templates[0].id;
      }
      select.addEventListener('change', this.handleTemplateSelect.bind(this));
      this.elTemplateSelect = select;

      selectField.appendChild(selectLabel);
      selectField.appendChild(select);
      section.appendChild(selectField);

      const editorField = this.createEl('div', ['field'], null);
      const editorLabel = this.createEl('label', ['field__label'], 'Contenido de la plantilla');
      editorLabel.htmlFor = 'template-content';

      const editor = this.createEl('textarea', ['textarea'], null);
      editor.id = 'template-content';
      editor.rows = 9;
      editor.spellcheck = true;
      editor.value = templates.length > 0 ? templates[0].content : '';
      editor.addEventListener('input', this.handleTemplateInput.bind(this));
      this.elTemplateContent = editor;

      editorField.appendChild(editorLabel);
      editorField.appendChild(editor);
      editorField.appendChild(this.createEl('p', ['field__hint'], 'Los cambios se guardan en este navegador.'));
      section.appendChild(editorField);
      return section;
    }

    buildRequestSection() {
      const section = this.createEl('div', ['panel-section'], null);
      section.appendChild(this.createEl('h3', ['panel-section__title'], 'Tu pedido'));

      const field = this.createEl('div', ['field'], null);
      const label = this.createEl('label', ['field__label'], 'Contale al agente qué necesitás');
      label.htmlFor = 'request-input';

      const textarea = this.createEl('textarea', ['textarea'], null);
      textarea.id = 'request-input';
      textarea.rows = 5;
      textarea.placeholder = 'Ej: Quiero lanzar la web en dos semanas y sumar un panel de administración.';
      textarea.addEventListener('input', this.handleRequestInput.bind(this));
      this.elRequest = textarea;

      field.appendChild(label);
      field.appendChild(textarea);
      section.appendChild(field);

      const micButton = this.createEl('button', ['btn', 'btn--secondary', 'btn--mic'], 'Dictar pedido');
      micButton.type = 'button';
      micButton.setAttribute('aria-pressed', 'false');
      micButton.addEventListener('click', this.handleMicClick.bind(this));
      this.elMicBtn = micButton;
      section.appendChild(micButton);

      const status = this.createEl('p', ['voice-status'], '');
      status.setAttribute('aria-live', 'polite');
      this.elVoiceStatus = status;
      section.appendChild(status);
      return section;
    }

    buildResultSection() {
      const section = this.createEl('div', ['panel-section'], null);
      section.appendChild(this.createEl('h3', ['panel-section__title'], 'Resultado'));

      const actions = this.createEl('div', ['panel-actions'], null);
      const buildButton = this.createEl('button', ['btn', 'btn--primary'], 'Armar y copiar prompt');
      buildButton.type = 'button';
      buildButton.addEventListener('click', this.handleBuildPromptClick.bind(this));
      this.elBuildBtn = buildButton;
      actions.appendChild(buildButton);
      section.appendChild(actions);

      const feedback = this.createEl('p', ['panel-feedback'], '');
      feedback.setAttribute('role', 'status');
      feedback.setAttribute('aria-live', 'polite');
      this.elFeedback = feedback;
      section.appendChild(feedback);

      const previewField = this.createEl('div', ['field'], null);
      const previewLabel = this.createEl('label', ['field__label'], 'Vista previa del prompt');
      previewLabel.htmlFor = 'prompt-preview';

      const preview = this.createEl('textarea', ['textarea', 'prompt-preview'], null);
      preview.id = 'prompt-preview';
      preview.rows = 7;
      preview.readOnly = true;
      preview.spellcheck = false;
      preview.placeholder = 'Acá vas a ver el prompt final antes de copiarlo.';
      this.elPreview = preview;

      previewField.appendChild(previewLabel);
      previewField.appendChild(preview);
      section.appendChild(previewField);
      return section;
    }

    handleDeskClick(agentId) {
      if (typeof this.onDeskSelect === 'function') {
        this.onDeskSelect(agentId);
      }
    }

    handleClosePanel() {
      this.notifyPanelHandler('onClose', null);
    }

    handleStateChange() {
      if (this.elStateSelect) {
        this.notifyPanelHandler('onStateChange', this.elStateSelect.value);
      }
    }

    handleGuideClick() {
      this.notifyPanelHandler('onGuideClick', null);
    }

    findPanelTemplate(templateId) {
      for (const template of this.panelTemplates) {
        if (template.id === templateId) {
          return template;
        }
      }
      return null;
    }

    handleTemplateSelect() {
      const templateId = this.elTemplateSelect ? this.elTemplateSelect.value : '';
      const template = this.findPanelTemplate(templateId);
      if (template && this.elTemplateContent) {
        this.elTemplateContent.value = template.content;
      }
      this.notifyPanelHandler('onTemplateSelect', templateId);
    }

    handleTemplateInput() {
      const templateId = this.elTemplateSelect ? this.elTemplateSelect.value : '';
      const value = this.elTemplateContent ? this.elTemplateContent.value : '';
      const template = this.findPanelTemplate(templateId);
      if (template) {
        template.content = value;
      }
      this.notifyPanelHandler('onTemplateContentChange', value);
    }

    handleRequestInput() {
      this.notifyPanelHandler('onRequestChange', this.getRequestText());
    }

    handleMicClick() {
      this.notifyPanelHandler('onMicClick', null);
    }

    handleBuildPromptClick() {
      this.notifyPanelHandler('onBuildPrompt', null);
    }

    getSelectedTemplateId() {
      return this.elTemplateSelect ? this.elTemplateSelect.value : '';
    }

    getTemplateContent() {
      return this.elTemplateContent ? this.elTemplateContent.value : '';
    }

    getRequestText() {
      return this.elRequest ? this.elRequest.value : '';
    }

    getGuideText() {
      return this.currentGuideText;
    }

    getCurrentAgentId() {
      return this.currentAgentId;
    }

    isPanelOpen() {
      return Boolean(this.panelEl && this.panelEl.hidden === false);
    }

    setRequestText(text) {
      if (!this.elRequest) {
        return;
      }
      this.elRequest.value = typeof text === 'string' ? text : '';
    }

    focusRequest() {
      if (!this.elRequest) {
        return;
      }
      this.elRequest.focus();
      const length = this.elRequest.value.length;
      if (typeof this.elRequest.setSelectionRange === 'function') {
        this.elRequest.setSelectionRange(length, length);
      }
    }

    setVoiceStatus(message, type) {
      if (!this.elVoiceStatus) {
        return;
      }
      this.elVoiceStatus.classList.remove('voice-status--listening', 'voice-status--ok', 'voice-status--error');
      if (type === 'listening' || type === 'ok' || type === 'error') {
        this.elVoiceStatus.classList.add('voice-status--' + type);
      }
      this.elVoiceStatus.textContent = typeof message === 'string' ? message : '';
    }

    setMicState(isRecording) {
      if (!this.elMicBtn) {
        return;
      }
      if (isRecording === true) {
        this.elMicBtn.classList.add('btn--recording');
        this.elMicBtn.setAttribute('aria-pressed', 'true');
        this.elMicBtn.textContent = 'Detener dictado';
      } else {
        this.elMicBtn.classList.remove('btn--recording');
        this.elMicBtn.setAttribute('aria-pressed', 'false');
        this.elMicBtn.textContent = 'Dictar pedido';
      }
    }

    setMicAvailable(isAvailable) {
      if (!this.elMicBtn) {
        return;
      }
      if (isAvailable === true) {
        this.elMicBtn.disabled = false;
        this.elMicBtn.removeAttribute('title');
      } else {
        this.elMicBtn.disabled = true;
        this.elMicBtn.setAttribute('title', 'Tu navegador no permite dictado por voz.');
      }
    }

    setGuideSpeaking(isSpeaking) {
      if (!this.elGuideBtn) {
        return;
      }
      if (isSpeaking === true) {
        this.elGuideBtn.setAttribute('aria-pressed', 'true');
        this.elGuideBtn.textContent = 'Detener lectura';
      } else {
        this.elGuideBtn.setAttribute('aria-pressed', 'false');
        this.elGuideBtn.textContent = 'Escuchar guía';
      }
    }

    setFeedback(message, type) {
      if (!this.elFeedback) {
        return;
      }
      this.elFeedback.textContent = typeof message === 'string' ? message : '';
      if (type === 'error') {
        this.elFeedback.classList.add('panel-feedback--error');
      } else {
        this.elFeedback.classList.remove('panel-feedback--error');
      }
    }

    setPromptPreview(promptText) {
      if (!this.elPreview) {
        return;
      }
      this.elPreview.value = typeof promptText === 'string' ? promptText : '';
      this.elPreview.scrollTop = 0;
    }
  }

  window.OfficeView = OfficeView;
})();
