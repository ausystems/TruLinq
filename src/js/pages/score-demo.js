import '../../styles/main.css';
import '../../styles/pages/score-demo.css';
import { boot } from '../main.js';
import { gaugeHTML, runGauge } from '../gauge.js';

/* Trulinq Score samples. The page already says every number in text (score-demo/index.html, written from the same
   rules as the engine); this only mounts each sample's gauge, which reads its score out the first time it is seen. */
function samples() {
  document.querySelectorAll('[data-sample]').forEach((card) => {
    const mount = card.querySelector('[data-sample-gauge]');
    const factors = card.dataset.factors.split(',').map(Number);
    mount.innerHTML = gaugeHTML();
    runGauge(mount.querySelector('[data-gauge-root]'), factors, { trigger: card });
  });
}

boot(samples);
