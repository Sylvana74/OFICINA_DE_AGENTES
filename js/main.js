'use strict';

(function () {
  class App {
    constructor() {
      this.model = null;
      this.view = null;
      this.controller = null;
    }

    start() {
      if (!window.OfficeModel || !window.OfficeView || !window.OfficeController) {
        return;
      }
      this.model = new window.OfficeModel();
      this.view = new window.OfficeView(document);
      this.controller = new window.OfficeController(this.model, this.view);
      this.controller.init();
    }
  }

  function onReady() {
    const app = new App();
    app.start();
  }

  document.addEventListener('DOMContentLoaded', onReady.bind(this));
})();
