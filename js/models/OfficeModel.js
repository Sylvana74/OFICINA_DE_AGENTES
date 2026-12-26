'use strict';

(function () {
  class OfficeModel {
    constructor() {
      this.templatesStorageKey = 'oficina_agentes_templates_v1';
      this.statesStorageKey = 'oficina_agentes_agent_states_v1';
      this.stateOptions = [
        { id: 'waiting', label: 'En espera' },
        { id: 'working', label: 'Trabajando' },
        { id: 'ready', label: 'Listo' }
      ];
      this.storageAvailable = this.checkStorage();
      this.agents = this.createAgents();
      this.templates = [];
      this.templates = this.loadTemplates();
      this.applyStoredAgentStates();
    }

    checkStorage() {
      try {
        const testKey = 'oficina_agentes_test';
        window.localStorage.setItem(testKey, '1');
        window.localStorage.removeItem(testKey);
        return true;
      } catch (error) {
        return false;
      }
    }

    createAgents() {
      return [
        {
          id: 'orquestador',
          number: '01',
          name: 'Orquestador',
          role: 'Coordinación de proyectos',
          description: 'Ordena el pedido, define el alcance y reparte tareas entre los demás agentes.',
          file: 'AGENTES/01_orquestador.md',
          instruction: 'Tomá el pedido y la plantilla, detectá ambigüedades y devolvé un plan de trabajo con próximos pasos claros y responsables.',
          color: '#5b6ee1',
          initialState: 'waiting',
          state: 'waiting'
        },
        {
          id: 'arquitecto',
          number: '02',
          name: 'Arquitecto',
          role: 'Diseño de la solución',
          description: 'Define la arquitectura MVC, el modelo de datos y las decisiones técnicas.',
          file: 'AGENTES/02_arquitecto.md',
          instruction: 'Proponé una arquitectura MVC concreta con archivos, responsabilidades y decisiones técnicas justificadas.',
          color: '#2a9d8f',
          initialState: 'waiting',
          state: 'waiting'
        },
        {
          id: 'implementador',
          number: '03',
          name: 'Implementador',
          role: 'Desarrollo full-stack',
          description: 'Escribe el código por lotes siguiendo la arquitectura aprobada.',
          file: 'AGENTES/03_implementador.md',
          instruction: 'Entregá código limpio y modular en lotes pequeños, mostrando archivos y cambios antes de escribir.',
          color: '#e8663a',
          initialState: 'waiting',
          state: 'waiting'
        },
        {
          id: 'qa',
          number: '04',
          name: 'QA Juez',
          role: 'Pruebas y calidad',
          description: 'Revisa los entregables, busca errores y valida los criterios de aceptación.',
          file: 'AGENTES/04_qa_juez.md',
          instruction: 'Revisá el entregable con ojo crítico: listá hallazgos priorizados, pasos para reproducir y criterios de aceptación.',
          color: '#8e5bd9',
          initialState: 'waiting',
          state: 'waiting'
        },
        {
          id: 'marketer',
          number: '05',
          name: 'Marketer',
          role: 'Marca y crecimiento',
          description: 'Arma la propuesta de valor, el mensaje y el plan de lanzamiento.',
          file: 'AGENTES/05_marketer.md',
          instruction: 'Armá el mensaje, la propuesta de valor y un plan de contenidos y lanzamiento accionable.',
          color: '#d94f7a',
          initialState: 'waiting',
          state: 'waiting'
        }
      ];
    }

    getAgents() {
      return this.agents.slice();
    }

    getAgentById(agentId) {
      for (const agent of this.agents) {
        if (agent.id === agentId) {
          return agent;
        }
      }
      return null;
    }

    getStateOptions() {
      return this.stateOptions.slice();
    }

    getStateLabel(stateId) {
      for (const option of this.stateOptions) {
        if (option.id === stateId) {
          return option.label;
        }
      }
      return '';
    }

    isValidState(stateId) {
      return this.getStateLabel(stateId) !== '';
    }

    setAgentState(agentId, stateId) {
      if (!this.isValidState(stateId)) {
        throw new Error('Estado inválido: ' + stateId);
      }
      const agent = this.getAgentById(agentId);
      if (!agent) {
        throw new Error('Agente no encontrado: ' + agentId);
      }
      agent.state = stateId;
      this.persistAgentStates();
      return agent;
    }

    resetAgentStates() {
      for (const agent of this.agents) {
        agent.state = agent.initialState;
      }
      this.persistAgentStates();
      return this.getAgents();
    }

    persistAgentStates() {
      if (!this.storageAvailable) {
        return false;
      }
      const states = {};
      for (const agent of this.agents) {
        states[agent.id] = agent.state;
      }
      try {
        window.localStorage.setItem(this.statesStorageKey, JSON.stringify(states));
        return true;
      } catch (error) {
        return false;
      }
    }

    applyStoredAgentStates() {
      if (!this.storageAvailable) {
        return;
      }
      let stored = null;
      try {
        const raw = window.localStorage.getItem(this.statesStorageKey);
        if (raw) {
          stored = JSON.parse(raw);
        }
      } catch (error) {
        stored = null;
      }
      if (!stored || typeof stored !== 'object') {
        return;
      }
      for (const agent of this.agents) {
        const stateId = stored[agent.id];
        if (typeof stateId === 'string' && this.isValidState(stateId)) {
          agent.state = stateId;
        }
      }
    }

    createDefaultTemplates() {
      const resenasContent = [
        '# Proyecto: Reseñas al Toque',
        '',
        '## Resumen',
        'App web para que negocios locales consigan más reseñas en Google con un clic y filtren las experiencias negativas antes de que lleguen a la ficha pública.',
        '',
        '## Objetivo',
        '- Aumentar el volumen de reseñas positivas de negocios locales.',
        '',
        '## Público',
        '- Comercios gastronómicos, estéticas, talleres y prestadores de servicios con ficha de Google activa.',
        '',
        '## Flujo principal',
        '1. El cliente escanea un QR o abre un link con el parámetro ?b=<slug>.',
        '2. Puntúa del 1 al 5.',
        '3. Con 4 o 5 estrellas va directo a Google; con 1 a 3 deja feedback privado.',
        '4. El negocio ve métricas y feedback en un panel.',
        '',
        '## Alcance del MVP',
        '- Página pública mobile-first.',
        '- Panel de administración con login.',
        '- QR descargable por sucursal.',
        '',
        '## Criterios de aceptación',
        '- El flujo completo funciona en celular.',
        '- No se muestran datos privados en la vista pública.'
      ].join('\n');

      const lenceriaContent = [
        '# Proyecto: Lencería a Medida',
        '',
        '## Resumen',
        'Marca de lencería confeccionada a medida con catálogo online, turnos para toma de medidas y seguimiento de pedidos.',
        '',
        '## Objetivo',
        '- Vender prendas personalizadas sin intermediarios y profesionalizar la experiencia de compra.',
        '',
        '## Público',
        '- Mujeres que buscan calce exacto, encaje y diseños exclusivos.',
        '',
        '## Oferta',
        '- Líneas: novia, cotidiana y corsetería.',
        '- Proceso: consulta, toma de medidas, confección y entrega.',
        '',
        '## Sitio web',
        '- Landing con galería, guía de talles y formulario de turno.',
        '- Integración con WhatsApp para consultas.',
        '- Sección de cuidados y preguntas frecuentes.',
        '',
        '## Criterios de aceptación',
        '- La galería carga rápido en celular.',
        '- El turno llega con los datos de contacto completos.',
        '- El tono de marca es cuidado y consistente.'
      ].join('\n');

      const blancoContent = [
        '# Proyecto: [Nombre del proyecto]',
        '',
        '## Resumen',
        '[Describí en dos o tres oraciones qué es el proyecto y a quién ayuda.]',
        '',
        '## Objetivo',
        '- [Resultado principal que se busca.]',
        '',
        '## Público',
        '- [Cliente ideal y contexto de uso.]',
        '',
        '## Alcance del MVP',
        '- [Funcionalidad imprescindible 1.]',
        '- [Funcionalidad imprescindible 2.]',
        '- [Funcionalidad imprescindible 3.]',
        '',
        '## Fuera de alcance',
        '- [Lo que no se incluye en esta primera etapa.]',
        '',
        '## Criterios de aceptación',
        '- [Condición verificable 1.]',
        '- [Condición verificable 2.]',
        '',
        '## Notas',
        '- [Decisiones, riesgos o dependencias.]'
      ].join('\n');

      return [
        {
          id: 'resenas-al-toque',
          name: 'Reseñas al toque',
          description: 'Flujo de reseñas con QR, filtro de experiencias y panel para negocios locales.',
          content: resenasContent,
          builtIn: true
        },
        {
          id: 'lenceria-a-medida',
          name: 'Lencería a medida',
          description: 'Catálogo, turnos y pedidos para una marca de lencería personalizada.',
          content: lenceriaContent,
          builtIn: true
        },
        {
          id: 'nuevo-proyecto',
          name: 'Nuevo proyecto en blanco',
          description: 'Estructura Markdown base para arrancar un proyecto desde cero.',
          content: blancoContent,
          builtIn: true
        }
      ];
    }

    hasTemplateWithId(list, templateId) {
      for (const item of list) {
        if (item.id === templateId) {
          return true;
        }
      }
      return false;
    }

    normalizeTemplate(item) {
      return {
        id: item.id,
        name: item.name,
        description: typeof item.description === 'string' ? item.description : '',
        content: item.content,
        builtIn: item.builtIn === true
      };
    }

    loadTemplates() {
      const defaults = this.createDefaultTemplates();
      let stored = null;
      if (this.storageAvailable) {
        try {
          const raw = window.localStorage.getItem(this.templatesStorageKey);
          if (raw) {
            stored = JSON.parse(raw);
          }
        } catch (error) {
          stored = null;
        }
      }
      if (!Array.isArray(stored) || stored.length === 0) {
        this.templates = defaults;
        this.persistTemplates();
        return this.templates;
      }
      const valid = [];
      for (const item of stored) {
        if (
          item &&
          typeof item.id === 'string' &&
          typeof item.name === 'string' &&
          typeof item.content === 'string'
        ) {
          valid.push(this.normalizeTemplate(item));
        }
      }
      if (valid.length === 0) {
        this.templates = defaults;
        this.persistTemplates();
        return this.templates;
      }
      for (const def of defaults) {
        if (!this.hasTemplateWithId(valid, def.id)) {
          valid.push(def);
        }
      }
      this.templates = valid;
      this.persistTemplates();
      return this.templates;
    }

    persistTemplates() {
      if (!this.storageAvailable) {
        return false;
      }
      try {
        window.localStorage.setItem(this.templatesStorageKey, JSON.stringify(this.templates));
        return true;
      } catch (error) {
        return false;
      }
    }

    getTemplates() {
      return this.templates.slice();
    }

    getTemplateById(templateId) {
      for (const template of this.templates) {
        if (template.id === templateId) {
          return template;
        }
      }
      return null;
    }

    saveTemplate(template) {
      if (
        !template ||
        typeof template.id !== 'string' ||
        template.id.trim() === '' ||
        typeof template.name !== 'string' ||
        template.name.trim() === '' ||
        typeof template.content !== 'string'
      ) {
        throw new Error('Plantilla inválida');
      }
      const normalized = this.normalizeTemplate(template);
      let replaced = false;
      for (let i = 0; i < this.templates.length; i++) {
        if (this.templates[i].id === normalized.id) {
          this.templates[i] = normalized;
          replaced = true;
          break;
        }
      }
      if (!replaced) {
        this.templates.push(normalized);
      }
      this.persistTemplates();
      return normalized;
    }

    resetTemplates() {
      this.templates = this.createDefaultTemplates();
      this.persistTemplates();
      return this.getTemplates();
    }

    buildPrompt(agentId, templateId, request) {
      const agent = this.getAgentById(agentId);
      if (!agent) {
        throw new Error('Agente no encontrado: ' + agentId);
      }
      const template = this.getTemplateById(templateId);
      if (!template) {
        throw new Error('Plantilla no encontrada: ' + templateId);
      }
      const cleanRequest = String(request || '').trim();
      const lines = [];
      lines.push('# Pedido para ' + agent.number + ' · ' + agent.name + ': ' + template.name);
      lines.push('');
      lines.push('## Agente asignado');
      lines.push('- Nombre: ' + agent.number + ' · ' + agent.name);
      lines.push('- Rol: ' + agent.role);
      lines.push('- Referencia: ' + agent.file);
      lines.push('- Consigna: ' + agent.instruction);
      lines.push('');
      lines.push('## Plantilla Markdown del proyecto');
      lines.push(template.content.trim());
      lines.push('');
      lines.push('## Pedido del usuario');
      if (cleanRequest.length > 0) {
        lines.push(cleanRequest);
      } else {
        lines.push('(Sin pedido adicional: usá la plantilla como guía principal.)');
      }
      lines.push('');
      lines.push('## Formato de entrega');
      lines.push('- Respondé en Markdown, listo para copiar y usar.');
      lines.push('- Si falta información clave, hacé supuestos explícitos y avisalos.');
      lines.push('- Cerrá con próximos pasos concretos.');
      return lines.join('\n');
    }
  }

  window.OfficeModel = OfficeModel;
})();
