# Oficina de Agentes

Frontend visual liviano y *local-first* que representa una **oficina virtual isométrica 2D/flat** con 5 agentes de IA especializados para organizar proyectos, dictar pedidos por voz y generar prompts listos para pegar en OpenCode (VS Code).

🔗 **Demo en vivo:** [https://oficinadeagentes-phi.vercel.app](https://oficinadeagentes-phi.vercel.app)

---

## Los 5 agentes

| N.º | Agente | Rol | Archivo de referencia |
| :--- | :--- | :--- | :--- |
| 01 | **Orquestador** | Coordinación de proyectos y flujo general | `AGENTES/01_orquestador.md` |
| 02 | **Arquitecto** | Diseño de la solución y estructura técnica | `AGENTES/02_arquitecto.md` |
| 03 | **Implementador** | Desarrollo full-stack por lotes | `AGENTES/03_implementador.md` |
| 04 | **QA Juez** | Pruebas, validación y calidad | `AGENTES/04_qa_juez.md` |
| 05 | **Marketer** | Marca, posicionamiento y crecimiento | `AGENTES/05_marketer.md` |

---

## Características principales

- **Escena isométrica liviana (HTML5 + CSS3):** 5 escritorios interactivos con animaciones diferenciadas según el estado de cada agente (`En espera`, `Trabajando` y `Listo`), respetando `prefers-reduced-motion`.
- **Panel lateral guiado:** Al hacer clic en un escritorio se abre el panel con el rol, selector de estado, guía rápida, selector/editor de plantillas Markdown y área de pedido.
- **Voz en español (`es-AR`):**
  - Dictado del pedido con `SpeechRecognition` / `webkitSpeechRecognition`.
  - Lectura en voz alta de la guía con `SpeechSynthesis`.
- **Generador de prompts:** Combina el agente elegido, la plantilla Markdown del proyecto y tu pedido, muestra la vista previa y copia el resultado al portapapeles.
- **Persistencia local (`localStorage`):** Guarda automáticamente el estado de cada agente y tus ediciones de plantillas Markdown (*Reseñas al toque*, *Lencería a medida* y *Nuevo proyecto en blanco*) sin servidores ni cuentas.

---

## Arquitectura y estructura

Construido con **Vanilla JavaScript (ES6)** bajo arquitectura **MVC estricta** (sin frameworks, sin `innerHTML`, sin funciones flecha, sin `var` y con manipulación segura del DOM):

```text
OFICINA_AGENTES/
├── index.html
├── css/
│   └── styles.css
└── js/
    ├── main.js
    ├── models/
    │   └── OfficeModel.js
    ├── views/
    │   └── OfficeView.js
    └── controllers/
        └── OfficeController.js

```
Cómo usarlo en local
Cloná el repositorio:
git clone [https://github.com/Sylvana74/OFICINA_DE_AGENTES.git](https://github.com/Sylvana74/OFICINA_DE_AGENTES.git)
cd OFICINA_DE_AGENTES
Levantá un servidor local (recomendado para que el micrófono y el portapapeles funcionen sin restricciones):
python -m http.server 8000
Abrí http://localhost:8000 en Chrome o Edge.

Autoría
Desarrollado por Sylvana Luzuriaga

