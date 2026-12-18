(()=>{'use strict';
 const start=()=>window.CyberNestCatalog?.render('courses');
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
