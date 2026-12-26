'use strict';

(function () {
  class OfficeController {
    constructor(model, view) {
      this.model = model;
      this.view = view;
      this.currentAgentId = null;

      this.recognition = null;
      this.recognitionSupported = false;
      this.isListening = false;
      this.dictationAgentId = null;
      this.dictationBaseText = '';
      this.recognitionErrored = false;

      this.synthesisSupported = false;
      this.isSpeaking = false;
      this.utterance = null;
    }

    init() {
      this.setupSpeechSupport();
      this.setupRecognition();
      this.view.init();
      this.view.bindDeskSelection(this.handleDeskSelected.bind(this));
      this.view.bindPanelHandlers({
        onClose: this.handleClosePanel.bind(this),
        onStateChange: this.handleStateChange.bind(this),
        onTemplateSelect: this.handleTemplateSelect.bind(this),
        onTemplateContentChange: this.handleTemplateContentChange.bind(this),
        onGuideClick: this.handleGuideClick.bind(this),
        onMicClick: this.handleMicClick.bind(this),
        onBuildPrompt: this.handleBuildPrompt.bind(this)
      });
      this.view.renderScene(this.model.getAgents(), this.model.getStateOptions());
      window.addEventListener('beforeunload', this.handlePageUnload.bind(this));
      window.addEventListener('pagehide', this.handlePageUnload.bind(this));
    }

    setupSpeechSupport() {
      this.synthesisSupported =
        typeof window.speechSynthesis !== 'undefined' &&
        typeof window.SpeechSynthesisUtterance === 'function';
    }

    setupRecognition() {
      this.recognitionSupported = false;
      this.recognition = null;
      const RecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!RecognitionCtor) {
        return;
      }
      const recognition = new RecognitionCtor();
      recognition.lang = 'es-AR';
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      this.recognition = recognition;
      this.recognitionSupported = true;
    }

    attachRecognitionHandlers() {
      if (!this.recognition) {
        return;
      }
      this.recognition.onstart = this.handleRecognitionStart.bind(this);
      this.recognition.onresult = this.handleRecognitionResult.bind(this);
      this.recognition.onerror = this.handleRecognitionError.bind(this);
      this.recognition.onend = this.handleRecognitionEnd.bind(this);
    }

    detachRecognitionHandlers() {
      if (!this.recognition) {
        return;
      }
      this.recognition.onstart = null;
      this.recognition.onresult = null;
      this.recognition.onerror = null;
      this.recognition.onend = null;
    }

    applyAgentState(agentId, stateId) {
      const agent = this.model.getAgentById(agentId);
      if (!agent || !this.model.isValidState(stateId)) {
        return null;
      }
      const updated = this.model.setAgentState(agentId, stateId);
      this.view.updateDeskState(updated.id, updated.state, this.model.getStateLabel(updated.state));
      return updated;
    }

    handleDeskSelected(agentId) {
      const agent = this.model.getAgentById(agentId);
      if (!agent) {
        return;
      }
      if (agentId === this.currentAgentId && this.view.isPanelOpen()) {
        return;
      }
      this.cancelDictation();
      this.stopSpeaking();

      this.currentAgentId = agentId;
      this.view.setActiveDesk(agentId);
      this.view.showPanel(agent, this.model.getTemplates(), this.model.getStateOptions());
      this.view.setMicAvailable(this.recognitionSupported);
      this.view.setMicState(false);
      this.view.setGuideSpeaking(false);

      if (this.recognitionSupported) {
        this.view.setVoiceStatus('Dictado en español (es-AR). Tocá el micrófono para hablar.', '');
      } else {
        this.view.setVoiceStatus('Tu navegador no soporta dictado por voz. Escribí el pedido a mano.', 'error');
      }
    }

    handleClosePanel() {
      this.cancelDictation();
      this.stopSpeaking();
      this.currentAgentId = null;
      this.view.setActiveDesk(null);
      this.view.hidePanel();
    }

    handleStateChange(stateId) {
      if (!this.currentAgentId) {
        return;
      }
      const updated = this.applyAgentState(this.currentAgentId, stateId);
      if (!updated) {
        this.view.setFeedback('No se pudo cambiar el estado.', 'error');
        return;
      }
      this.view.setFeedback('Estado actualizado: ' + this.model.getStateLabel(updated.state) + '.', 'ok');
    }

    handleTemplateSelect(templateId) {
      const template = this.model.getTemplateById(templateId);
      if (!template) {
        return;
      }
      this.view.setPromptPreview('');
      this.view.setFeedback('', 'ok');
    }

    handleTemplateContentChange(content) {
      const templateId = this.view.getSelectedTemplateId();
      if (!templateId) {
        return;
      }
      const existing = this.model.getTemplateById(templateId);
      if (!existing) {
        return;
      }
      this.model.saveTemplate({
        id: existing.id,
        name: existing.name,
        description: existing.description,
        content: content,
        builtIn: existing.builtIn
      });
      this.view.setPromptPreview('');
    }

    handleMicClick() {
      if (!this.currentAgentId || !this.view.isPanelOpen()) {
        return;
      }
      if (!this.recognitionSupported || !this.recognition) {
        this.view.setVoiceStatus('Tu navegador no soporta dictado por voz. Escribí el pedido a mano.', 'error');
        return;
      }
      if (this.isListening) {
        try {
          this.recognition.stop();
        } catch (error) {
          this.cancelDictation();
        }
        this.view.setVoiceStatus('Deteniendo dictado...', '');
        return;
      }
      if (this.isSpeaking) {
        this.stopSpeaking();
      }
      this.dictationAgentId = this.currentAgentId;
      this.dictationBaseText = this.view.getRequestText();
      this.recognitionErrored = false;
      this.attachRecognitionHandlers();
      try {
        this.recognition.start();
        this.isListening = true;
        this.view.setMicState(true);
        this.view.setVoiceStatus('Escuchando... hablá ahora.', 'listening');
        this.applyAgentState(this.dictationAgentId, 'working');
      } catch (error) {
        this.isListening = false;
        this.detachRecognitionHandlers();
        this.dictationAgentId = null;
        this.view.setMicState(false);
        this.view.setVoiceStatus('No pudimos iniciar el dictado. Probá de nuevo.', 'error');
      }
    }

    cancelDictation() {
      if (!this.recognition) {
        return;
      }
      const wasListening = this.isListening;
      this.isListening = false;
      this.dictationAgentId = null;
      this.detachRecognitionHandlers();
      if (wasListening) {
        try {
          if (typeof this.recognition.abort === 'function') {
            this.recognition.abort();
          } else {
            this.recognition.stop();
          }
        } catch (error) {
          return;
        }
      }
    }

    handleRecognitionStart() {
      if (
        !this.isListening ||
        this.dictationAgentId !== this.currentAgentId ||
        !this.view.isPanelOpen()
      ) {
        return;
      }
      this.view.setMicState(true);
      this.view.setVoiceStatus('Escuchando... hablá ahora.', 'listening');
    }

    handleRecognitionResult(event) {
      if (
        !this.isListening ||
        this.dictationAgentId !== this.currentAgentId ||
        !this.view.isPanelOpen()
      ) {
        return;
      }
      let finalText = '';
      let interimText = '';
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        if (!result || result.length === 0) {
          continue;
        }
        const transcript = result[0].transcript || '';
        if (result.isFinal) {
          finalText = finalText + transcript + ' ';
        } else {
          interimText = interimText + transcript + ' ';
        }
      }
      const combined = this.composeDictatedText(finalText, interimText);
      this.view.setRequestText(combined);
    }

    composeDictatedText(finalText, interimText) {
      let combined = this.dictationBaseText || '';
      combined = this.appendTextWithSpace(combined, finalText.trim());
      combined = this.appendTextWithSpace(combined, interimText.trim());
      return combined;
    }

    appendTextWithSpace(base, addition) {
      if (!addition) {
        return base;
      }
      if (!base) {
        return addition;
      }
      const lastChar = base.slice(-1);
      if (lastChar === ' ' || lastChar === '\n' || lastChar === '\t') {
        return base + addition;
      }
      return base + ' ' + addition;
    }

    getRecognitionErrorMessage(errorCode) {
      if (errorCode === 'not-allowed' || errorCode === 'service-not-allowed') {
        return 'No hay permiso para usar el micrófono. Revisá los permisos del navegador.';
      }
      if (errorCode === 'no-speech') {
        return 'No escuché nada. Tocá el micrófono y probá de nuevo.';
      }
      if (errorCode === 'audio-capture') {
        return 'No encontramos un micrófono disponible.';
      }
      if (errorCode === 'network') {
        return 'El dictado necesita conexión a internet en este navegador.';
      }
      if (errorCode === 'aborted') {
        return 'Dictado cancelado.';
      }
      return 'Hubo un problema con el dictado. Probá de nuevo.';
    }

    handleRecognitionError(event) {
      this.recognitionErrored = true;
      this.isListening = false;
      if (this.dictationAgentId !== this.currentAgentId || !this.view.isPanelOpen()) {
        return;
      }
      this.view.setMicState(false);
      const code = event && event.error ? event.error : '';
      const type = code === 'aborted' ? '' : 'error';
      this.view.setVoiceStatus(this.getRecognitionErrorMessage(code), type);
    }

    handleRecognitionEnd() {
      const wasActive = this.isListening;
      this.isListening = false;
      if (this.dictationAgentId !== this.currentAgentId || !this.view.isPanelOpen()) {
        this.recognitionErrored = false;
        return;
      }
      this.view.setMicState(false);
      if (this.recognitionErrored) {
        this.recognitionErrored = false;
        return;
      }
      if (wasActive) {
        this.view.setVoiceStatus('Dictado detenido.', 'ok');
      }
    }

    handleGuideClick() {
      if (!this.currentAgentId || !this.view.isPanelOpen()) {
        return;
      }
      if (!this.synthesisSupported) {
        this.view.setVoiceStatus('La lectura en voz alta no está disponible en este navegador.', 'error');
        return;
      }
      if (this.isSpeaking) {
        this.stopSpeaking();
        return;
      }
      const text = this.view.getGuideText();
      if (!text) {
        return;
      }
      this.cancelDictation();

      const utterance = new window.SpeechSynthesisUtterance(text);
      utterance.lang = 'es-AR';
      utterance.rate = 1;
      utterance.pitch = 1;
      utterance.onstart = this.handleSpeechStart.bind(this);
      utterance.onend = this.handleSpeechEnd.bind(this);
      utterance.onerror = this.handleSpeechError.bind(this);

      this.utterance = utterance;
      this.isSpeaking = true;
      this.view.setGuideSpeaking(true);
      try {
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utterance);
      } catch (error) {
        this.isSpeaking = false;
        this.utterance = null;
        this.view.setGuideSpeaking(false);
        this.view.setVoiceStatus('No pudimos leer la guía en voz alta.', 'error');
      }
    }

    stopSpeaking() {
      this.isSpeaking = false;
      if (this.utterance) {
        this.utterance.onstart = null;
        this.utterance.onend = null;
        this.utterance.onerror = null;
        this.utterance = null;
      }
      if (this.synthesisSupported) {
        try {
          window.speechSynthesis.cancel();
        } catch (error) {
          this.isSpeaking = false;
        }
      }
      if (this.view && this.view.isPanelOpen()) {
        this.view.setGuideSpeaking(false);
      }
    }

    handleSpeechStart() {
      if (this.isSpeaking && this.view.isPanelOpen()) {
        this.view.setGuideSpeaking(true);
      }
    }

    handleSpeechEnd() {
      this.isSpeaking = false;
      this.utterance = null;
      if (this.view.isPanelOpen()) {
        this.view.setGuideSpeaking(false);
      }
    }

    handleSpeechError(event) {
      this.isSpeaking = false;
      this.utterance = null;
      if (!this.view.isPanelOpen()) {
        return;
      }
      this.view.setGuideSpeaking(false);
      const code = event && event.error ? event.error : '';
      if (code !== 'interrupted' && code !== 'canceled') {
        this.view.setVoiceStatus('No pudimos leer la guía en voz alta.', 'error');
      }
    }

    handleBuildPrompt() {
      if (!this.currentAgentId || !this.view.isPanelOpen()) {
        return;
      }
      const agentId = this.currentAgentId;
      const templateId = this.view.getSelectedTemplateId();
      const requestText = this.view.getRequestText();
      let prompt = '';
      try {
        prompt = this.model.buildPrompt(agentId, templateId, requestText);
      } catch (error) {
        const message = error && error.message ? error.message : 'No pudimos armar el prompt.';
        this.view.setFeedback(message, 'error');
        return;
      }
      this.view.setPromptPreview(prompt);
      this.copyTextToClipboard(prompt).then(function () {
        const updated = this.applyAgentState(agentId, 'ready');
        if (this.currentAgentId === agentId && this.view.isPanelOpen()) {
          if (updated) {
            this.view.setFeedback(
              'Prompt armado y copiado. ' + updated.number + ' ' + updated.name + ' quedó en Listo.',
              'ok'
            );
          } else {
            this.view.setFeedback('Prompt armado y copiado al portapapeles.', 'ok');
          }
        }
      }.bind(this)).catch(function () {
        if (this.currentAgentId === agentId && this.view.isPanelOpen()) {
          this.view.setFeedback(
            'El prompt quedó en la vista previa, pero no se pudo copiar. Copialo manualmente.',
            'error'
          );
        }
      }.bind(this));
    }

    copyTextToClipboard(text) {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        return navigator.clipboard.writeText(text).catch(function () {
          return this.legacyCopy(text);
        }.bind(this));
      }
      return this.legacyCopy(text);
    }

    legacyCopy(text) {
      return new Promise(function (resolve, reject) {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', 'readonly');
        textarea.setAttribute('aria-hidden', 'true');
        textarea.style.position = 'fixed';
        textarea.style.top = '-1000px';
        textarea.style.left = '-1000px';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        let copied = false;
        try {
          copied = document.execCommand('copy');
        } catch (error) {
          copied = false;
        }
        document.body.removeChild(textarea);
        if (copied) {
          resolve(true);
        } else {
          reject(new Error('No se pudo copiar al portapapeles.'));
        }
      });
    }

    handlePageUnload() {
      this.cancelDictation();
      this.isSpeaking = false;
      if (this.utterance) {
        this.utterance.onstart = null;
        this.utterance.onend = null;
        this.utterance.onerror = null;
        this.utterance = null;
      }
      if (this.synthesisSupported) {
        try {
          window.speechSynthesis.cancel();
        } catch (error) {
          this.isSpeaking = false;
        }
      }
      if (this.view && typeof this.view.destroy === 'function') {
        this.view.destroy();
      }
    }
  }

  window.OfficeController = OfficeController;
})();
