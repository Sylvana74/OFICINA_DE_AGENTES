'use strict';

(function () {
  class OfficeView {
    constructor(documentRef) {
      this.document = documentRef || document;
      this.sceneEl = null;
      this.panelEl = null;

      this.agentIds = [];
      this.stateLabels = {};
      this.deskEls = {};
      this.deskStateEls = {};
      this.deskBaseLabels = {};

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
    }

    init() {
      this.sceneEl = this.document.getElementById('office-scene');
      this.panelEl = this.document.getElementById('side-panel');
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

    renderScene(agents, stateOptions) {
      if (!this.sceneEl) {
        return;
      }
      this.agentIds = [];
      this.stateLabels = {};
      this.deskEls = {};
      this.deskStateEls = {};
      this.deskBaseLabels = {};

      if (stateOptions) {
        for (const option of stateOptions) {
          this.stateLabels[option.id] = option.label;
        }
      }

      this.sceneEl.textContent = '';

      for (let i = 0; i < agents.length; i++) {
        const agent = agents[i];
        const stateLabel = this.stateLabels[agent.state] || agent.state;
        const slot = this.createEl('div', ['desk-slot', 'desk-slot--' + (i + 1)], null);
        const desk = this.createDeskButton(agent, stateLabel);
        this.agentIds.push(agent.id);
        this.deskEls[agent.id] = desk;
        slot.appendChild(desk);
        this.sceneEl.appendChild(slot);
      }
    }

    createDeskButton(agent, stateLabel) {
      const baseLabel = agent.number + ' ' + agent.name + ', ' + agent.role;
      const desk = this.createEl('button', ['desk', 'desk--' + agent.id, 'desk--' + agent.state], null);
      desk.type = 'button';
      desk.setAttribute('data-agent-id', agent.id);
      desk.setAttribute('aria-controls', 'side-panel');
      desk.setAttribute('aria-expanded', 'false');
      desk.setAttribute('aria-label', baseLabel + '. Estado: ' + stateLabel + '.');

      const figure = this.createEl('span', ['desk__figure'], null);
      figure.setAttribute('aria-hidden', 'true');
      figure.appendChild(this.createEl('span', ['desk__head'], null));
      figure.appendChild(this.createEl('span', ['desk__body'], null));

      const table = this.createEl('span', ['desk__table'], null);
      table.setAttribute('aria-hidden', 'true');
      table.appendChild(this.createEl('span', ['desk__monitor'], null));
      table.appendChild(this.createEl('span', ['desk__keyboard'], null));

      const label = this.createEl('span', ['desk__label'], null);
      label.appendChild(this.createEl('span', ['desk__name'], agent.number + ' ' + agent.name));
      label.appendChild(this.createEl('span', ['desk__role'], agent.role));

      const stateRow = this.createEl('span', ['desk__state-row'], null);
      const dot = this.createEl('span', ['desk__dot'], null);
      dot.setAttribute('aria-hidden', 'true');
      const stateText = this.createEl('span', ['desk__state'], stateLabel);
      stateRow.appendChild(dot);
      stateRow.appendChild(stateText);
      label.appendChild(stateRow);

      desk.appendChild(figure);
      desk.appendChild(table);
      desk.appendChild(label);

      this.deskBaseLabels[agent.id] = baseLabel;
      this.deskStateEls[agent.id] = stateText;

      desk.addEventListener('click', this.handleDeskClick.bind(this, agent.id));
      return desk;
    }

    updateDeskState(agentId, stateId, stateLabel) {
      const desk = this.deskEls[agentId];
      if (!desk) {
        return;
      }
      desk.classList.remove('desk--waiting', 'desk--working', 'desk--ready');
      desk.classList.add('desk--' + stateId);

      const labelText = stateLabel || this.stateLabels[stateId] || stateId;
      const stateEl = this.deskStateEls[agentId];
      if (stateEl) {
        stateEl.textContent = labelText;
      }
      const baseLabel = this.deskBaseLabels[agentId];
      if (baseLabel) {
        desk.setAttribute('aria-label', baseLabel + '. Estado: ' + labelText + '.');
      }
      if (this.currentAgentId === agentId && this.elStateSelect) {
        this.elStateSelect.value = stateId;
      }
    }

    setActiveDesk(agentId) {
      for (const id of this.agentIds) {
        const desk = this.deskEls[id];
        if (!desk) {
          continue;
        }
        if (id === agentId) {
          desk.classList.add('desk--active');
          desk.setAttribute('aria-expanded', 'true');
        } else {
          desk.classList.remove('desk--active');
          desk.setAttribute('aria-expanded', 'false');
        }
      }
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
