/**
 * Returns "" or one root element, section.interactive-lab, for the posts that
 * have a playground. The post page places it between two prose fragments.
 */
export function renderPostInteractiveWidget(slug: string): string {
  if (slug === "babblescribe-private-voice-typing") {
    return renderBabbleScribeWidget();
  }
  if (slug === "healthforce-snowflake-anthropic-hackathon") {
    return renderHealthForceWidget();
  }
  if (slug === "recall-storm-gemini-hackathon") {
    return renderRecallStormWidget();
  }
  if (slug === "text-to-sql-agent") {
    return renderTextToSqlWidget();
  }
  return "";
}

function renderBabbleScribeWidget(): string {
  return `
    <section class="interactive-lab" id="babblescribe-lab" aria-labelledby="babblescribe-lab-title">
      <h2 class="title-sub lab-title" id="babblescribe-lab-title">Try BabbleScribe’s cleanup and routing</h2>
      <p class="lab-lead">Pick a dictation with a spoken correction, then change the network to see where your voice goes.</p>

      <div class="lab-tabs" role="tablist" aria-label="BabbleScribe playground modes">
        <button type="button" class="lab-tab active" role="tab" id="bf-tab-correction" aria-selected="true" aria-controls="bf-panel-correction" data-bf-tab="correction">Self-correction verifier (62/63)</button>
        <button type="button" class="lab-tab" role="tab" id="bf-tab-routing" aria-selected="false" aria-controls="bf-panel-routing" tabindex="-1" data-bf-tab="routing">Speech flow and privacy routing</button>
      </div>

      <div class="lab-panel active" role="tabpanel" id="bf-panel-correction" aria-labelledby="bf-tab-correction" data-bf-panel="correction">
        <p class="lab-note">Each case runs through the cleanup instructions and the guard that keeps your meaning.</p>

        <div class="lab-choices lab-choices-pairs" role="group" aria-label="Dictation test cases">
          <button type="button" class="btn btn-secondary lab-choice active" aria-pressed="true" data-bf-case="0">
            <span class="lab-choice-name">Number repair</span>
            <span class="lab-choice-sample">“20 minutes? No, no. 10 minutes.”</span>
          </button>
          <button type="button" class="btn btn-secondary lab-choice" aria-pressed="false" data-bf-case="1">
            <span class="lab-choice-name">Name repair</span>
            <span class="lab-choice-sample">“with Sarah, no no, with Priya”</span>
          </button>
          <button type="button" class="btn btn-secondary lab-choice" aria-pressed="false" data-bf-case="2">
            <span class="lab-choice-name">Tamil example</span>
            <span class="lab-choice-sample" lang="ta">“9 மணிக்கு, இல்ல 10 மணிக்கு”</span>
          </button>
          <button type="button" class="btn btn-secondary lab-choice" aria-pressed="false" data-bf-case="3">
            <span class="lab-choice-name">Guardrail look-alike</span>
            <span class="lab-choice-sample">“Not 20, but 10 people came”</span>
          </button>
        </div>

        <div class="lab-stage" id="bf-pipeline-stage">
          <div class="lab-raw">
            <h3 class="lab-col-title">Spoken dictation (raw ASR)</h3>
            <p class="lab-output" id="bf-raw-text">“Hey, can we schedule a meeting in 20 minutes? No, no. 10 minutes.”</p>
          </div>

          <div class="lab-compare">
            <div class="lab-col">
              <h3 class="lab-col-title">Old instructions and old guard (11 of 21 applied)</h3>
              <p class="lab-output" id="bf-old-output">“Hey, can we schedule a meeting in 20 minutes? No, no. 10 minutes.”</p>
              <p class="lab-reason" id="bf-old-reason"><span class="lab-verdict lab-fail">Why it failed:</span> Contradictory prompt rules: one clause applied spoken corrections while stronger clauses forbade removing words or changing numbers, so careful models kept both numbers.</p>
            </div>

            <div class="lab-col">
              <h3 class="lab-col-title">New instructions and new guard (62 of 63 applied)</h3>
              <p class="lab-output" id="bf-new-output">“Hey, can we schedule a meeting in 10 minutes?”</p>
              <p class="lab-reason" id="bf-new-reason"><span class="lab-verdict lab-pass">Guardrail pass:</span> Recognizes spoken repair (“No, no. 10 minutes”), drops superseded 20, and verifies no invented numbers or dropped negations.</p>
            </div>
          </div>
        </div>
      </div>

      <div class="lab-panel" role="tabpanel" id="bf-panel-routing" aria-labelledby="bf-tab-routing" data-bf-panel="routing">
        <p class="lab-note">Simulate network conditions or turn on the <strong>“Phone and my server only”</strong> switch to see where your voice goes. The order is the post’s example: home server first, then a cloud key, then the phone.</p>

        <div class="lab-controls">
          <div class="lab-choices" role="group" aria-label="Network simulation">
            <button type="button" class="btn btn-secondary lab-choice active" aria-pressed="true" data-bf-sim="normal"><span class="lab-choice-name">All providers ready</span></button>
            <button type="button" class="btn btn-secondary lab-choice" aria-pressed="false" data-bf-sim="server-busy"><span class="lab-choice-name">Home GPU busy</span></button>
            <button type="button" class="btn btn-secondary lab-choice" aria-pressed="false" data-bf-sim="offline"><span class="lab-choice-name">Airplane mode (offline)</span></button>
          </div>
          <label class="lab-check">
            <input type="checkbox" id="bf-privacy-switch">
            <span class="lab-check-label">“Phone and my server only”</span>
          </label>
        </div>

        <ol class="lab-nodes" id="bf-nodes-grid">
          <li class="lab-node active-route" data-node="server">
            <h3 class="lab-col-title"><span class="lab-node-step">Priority 1:</span> Home GPU server</h3>
            <p class="lab-node-state" id="bf-badge-server">Active handler</p>
            <p class="lab-reason">Whisper large-v3, a language-tuned model and a small Gemma cleanup on your own server, reached over a verified LAN or Tailscale address.</p>
          </li>

          <li class="lab-node" data-node="cloud">
            <h3 class="lab-col-title"><span class="lab-node-step">Priority 2:</span> BYO cloud key</h3>
            <p class="lab-node-state" id="bf-badge-cloud">Standby fallback</p>
            <p class="lab-reason">Direct to Groq, OpenAI or OpenRouter with a Keystore key. No middleman of mine.</p>
          </li>

          <li class="lab-node" data-node="phone">
            <h3 class="lab-col-title"><span class="lab-node-step">Priority 3:</span> On-phone model</h3>
            <p class="lab-node-state" id="bf-badge-phone">Offline ready</p>
            <p class="lab-reason">Whisper, Parakeet or Moonshine (about 100 MB, one time download). Your audio never leaves the device.</p>
          </li>
        </ol>

        <p class="lab-trace" id="bf-route-status" role="status" aria-live="polite">
          <strong>Route trace:</strong> Audio streamed to <strong>Home GPU server</strong> (verified private LAN or Tailscale address). Transcribed on the server, and cleaned up if you turned polishing on. Saved to encrypted on-device history.
        </p>
      </div>

      <script>
        (function() {
          const lab = document.getElementById('babblescribe-lab');
          if (!lab) return;

          // Tab switching
          const tabs = Array.from(lab.querySelectorAll('[data-bf-tab]'));
          const panels = lab.querySelectorAll('[data-bf-panel]');
          panels.forEach(p => { p.hidden = !p.classList.contains('active'); });
          function selectTab(tab) {
            const target = tab.getAttribute('data-bf-tab');
            tabs.forEach(t => {
              const active = t === tab;
              t.classList.toggle('active', active);
              t.setAttribute('aria-selected', String(active));
              t.tabIndex = active ? 0 : -1;
            });
            panels.forEach(p => {
              const match = p.getAttribute('data-bf-panel') === target;
              p.classList.toggle('active', match);
              p.hidden = !match;
            });
          }
          tabs.forEach((tab, i) => {
            tab.addEventListener('click', () => selectTab(tab));
            tab.addEventListener('keydown', e => {
              let next = -1;
              if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
              else if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
              else if (e.key === 'Home') next = 0;
              else if (e.key === 'End') next = tabs.length - 1;
              if (next < 0) return;
              e.preventDefault();
              tabs[next].focus();
              selectTab(tabs[next]);
            });
          });

          // Tamil runs get lang="ta" so assistive technology switches voice (WCAG 3.1.2).
          const TAMIL_RUN = /([\\u0B80-\\u0BFF](?:[\\u0B80-\\u0BFF0-9 ,]*[\\u0B80-\\u0BFF])?)/;
          function appendText(el, text) {
            text.split(TAMIL_RUN).forEach((part, i) => {
              if (!part) return;
              if (i % 2) {
                const span = document.createElement('span');
                span.lang = 'ta';
                span.textContent = part;
                el.appendChild(span);
              } else {
                el.appendChild(document.createTextNode(part));
              }
            });
          }
          function setText(el, text) {
            el.textContent = '';
            appendText(el, text);
          }

          // Show a pass, fail or neutral word, then the sentence.
          function setReason(el, tag, kind, text) {
            el.textContent = '';
            const word = document.createElement('span');
            word.className = 'lab-verdict' + (kind ? ' lab-' + kind : '');
            word.textContent = tag;
            el.appendChild(word);
            appendText(el, ' ' + text);
          }

          // Self-correction scenarios
          const cases = [
            {
              raw: '“Hey, can we schedule a meeting in 20 minutes? No, no. 10 minutes.”',
              oldOut: '“Hey, can we schedule a meeting in 20 minutes? No, no. 10 minutes.”',
              oldTag: 'Why it failed:', oldKind: 'fail',
              oldWhy: 'Contradictory prompt rules: one clause applied spoken corrections while stronger clauses forbade removing words or changing numbers, so careful models kept both numbers.',
              newOut: '“Hey, can we schedule a meeting in 10 minutes?”',
              newTag: 'Guardrail pass:', newKind: 'pass',
              newWhy: 'Recognizes spoken repair (“No, no. 10 minutes”), drops superseded 20, and verifies no invented numbers or dropped negations.'
            },
            {
              raw: '“The meeting is with Sarah, no no, with Priya.”',
              oldOut: '“The meeting is with Sarah, no no, with Priya.” (Rejected by safety check)',
              oldTag: 'Why it failed:', oldKind: 'fail',
              oldWhy: 'The old negation check only allowed “no” as a correction at the start of a sentence, so dropping “no no” triggered a false lost-negation alarm.',
              newOut: '“The meeting is with Priya.”',
              newTag: 'Guardrail pass:', newKind: 'pass',
              newWhy: 'Shape-aware negation verifier recognizes mid-sentence repair (“no no, with Priya”) as a correction rather than a dropped negation.'
            },
            {
              raw: '“நாளைக்கு காலைல 9 மணிக்கு, இல்ல 10 மணிக்கு call பண்ணு.”',
              oldOut: '“நாளைக்கு காலைல 9 மணிக்கு, இல்ல 10 மணிக்கு call பண்ணு.”',
              oldTag: 'Test set:', oldKind: '',
              oldWhy: 'Tamil examples using “இல்ல” (roughly “no”) are among the 21 test dictations where a correction should be applied. The old setup applied 11 of the 21.',
              newOut: '“நாளைக்கு காலைல 10 மணிக்கு call பண்ணு.”',
              newTag: 'Guardrail pass:', newKind: 'pass',
              newWhy: 'Recognizes the Tamil correction marker (“இல்ல 10 மணிக்கு”) and keeps only the corrected time.'
            },
            {
              raw: '“Not 20, but 10 people came to the review, and there is no problem.”',
              oldOut: '“Not 20, but 10 people came to the review, and there is no problem.” (17 of 17 kept)',
              oldTag: 'Look-alike test:', oldKind: '',
              oldWhy: 'Contrastive phrasing (“Not 20, but 10”) is not a spoken slip. Both numbers and the negation must survive untouched.',
              newOut: '“Not 20, but 10 people came to the review, and there is no problem.” (51 of 51 kept over 3 runs)',
              newTag: 'Guardrail pass:', newKind: 'pass',
              newWhy: 'Keeps both numbers in a contrastive statement. The check rejects output that drops “not” or turns “no problem” into “a problem”.'
            }
          ];

          const caseBtns = lab.querySelectorAll('[data-bf-case]');
          const rawEl = document.getElementById('bf-raw-text');
          const oldOutEl = document.getElementById('bf-old-output');
          const oldWhyEl = document.getElementById('bf-old-reason');
          const newOutEl = document.getElementById('bf-new-output');
          const newWhyEl = document.getElementById('bf-new-reason');

          caseBtns.forEach(btn => {
            btn.addEventListener('click', () => {
              const idx = parseInt(btn.getAttribute('data-bf-case'), 10);
              const c = cases[idx];
              if (!c) return;
              caseBtns.forEach(b => {
                b.classList.toggle('active', b === btn);
                b.setAttribute('aria-pressed', String(b === btn));
              });
              setText(rawEl, c.raw);
              setText(oldOutEl, c.oldOut);
              setReason(oldWhyEl, c.oldTag, c.oldKind, c.oldWhy);
              setText(newOutEl, c.newOut);
              setReason(newWhyEl, c.newTag, c.newKind, c.newWhy);
            });
          });

          // Routing simulator
          let simState = 'normal';
          const simBtns = lab.querySelectorAll('[data-bf-sim]');
          const privacySwitch = document.getElementById('bf-privacy-switch');
          const nodeServer = lab.querySelector('[data-node="server"]');
          const nodeCloud = lab.querySelector('[data-node="cloud"]');
          const nodePhone = lab.querySelector('[data-node="phone"]');
          const badgeServer = document.getElementById('bf-badge-server');
          const badgeCloud = document.getElementById('bf-badge-cloud');
          const badgePhone = document.getElementById('bf-badge-phone');
          const statusEl = document.getElementById('bf-route-status');

          function updateRouting() {
            const privateOnly = privacySwitch && privacySwitch.checked;
            [nodeServer, nodeCloud, nodePhone].forEach(n => {
              n.classList.remove('active-route', 'skipped-route', 'blocked-route');
            });

            if (simState === 'normal') {
              nodeServer.classList.add('active-route');
              badgeServer.textContent = 'Active handler';
              if (privateOnly) {
                nodeCloud.classList.add('blocked-route');
                badgeCloud.textContent = 'Blocked (privacy switch)';
              } else {
                badgeCloud.textContent = 'Standby fallback';
              }
              badgePhone.textContent = 'Offline ready';
              statusEl.innerHTML = '<strong>Route trace:</strong> Audio streamed to <strong>Home GPU server</strong> (verified private LAN or Tailscale address). Transcribed on the server, and cleaned up if you turned polishing on. Saved to encrypted on-device history.';
            } else if (simState === 'server-busy') {
              nodeServer.classList.add('skipped-route');
              badgeServer.textContent = 'Busy or unreachable';
              if (privateOnly) {
                nodeCloud.classList.add('blocked-route');
                badgeCloud.textContent = 'Blocked (privacy switch)';
                nodePhone.classList.add('active-route');
                badgePhone.textContent = 'Active fallback';
                statusEl.innerHTML = '<strong>Route trace:</strong> Home GPU server unreachable. Cloud skipped because <strong>“Phone and my server only”</strong> is on. Handed off to <strong>On-phone model</strong> (your audio never left the device).';
              } else {
                nodeCloud.classList.add('active-route');
                badgeCloud.textContent = 'Active fallback';
                badgePhone.textContent = 'Standby fallback';
                statusEl.innerHTML = '<strong>Route trace:</strong> Home GPU server busy. Automatically failed over to <strong>BYO cloud key</strong>. Showed one short line saying which provider handled the dictation.';
              }
            } else if (simState === 'offline') {
              nodeServer.classList.add('skipped-route');
              nodeCloud.classList.add(privateOnly ? 'blocked-route' : 'skipped-route');
              nodePhone.classList.add('active-route');
              badgeServer.textContent = 'Offline';
              badgeCloud.textContent = privateOnly ? 'Blocked (privacy switch)' : 'Offline';
              badgePhone.textContent = 'Active (offline)';
              statusEl.innerHTML = '<strong>Route trace:</strong> Network offline. <strong>On-phone model</strong> transcribes locally. History stays encrypted on the device and keys stay in the Android Keystore.';
            }
          }

          simBtns.forEach(btn => {
            btn.addEventListener('click', () => {
              simState = btn.getAttribute('data-bf-sim');
              simBtns.forEach(b => {
                b.classList.toggle('active', b === btn);
                b.setAttribute('aria-pressed', String(b === btn));
              });
              updateRouting();
            });
          });
          if (privacySwitch) {
            privacySwitch.addEventListener('change', updateRouting);
          }
        })();
      </script>
    </section>
  `;
}

function renderHealthForceWidget(): string {
  return `
    <section class="interactive-lab" id="healthforce-lab" aria-labelledby="healthforce-lab-title">
      <h2 class="title-sub lab-title" id="healthforce-lab-title">Try a three-role ER patient handoff on one Snowflake Cortex Agent</h2>
      <p class="lab-lead">Click through the three clinical roles to see how one Snowflake Cortex Agent serves the same patient, picked from 1.42M synthetic patients, with masking enforced in the data layer.</p>

      <div class="lab-choices" role="group" aria-label="Clinical roles">
        <button type="button" class="btn btn-secondary lab-choice active" aria-pressed="true" data-hf-role="0">
          <span class="lab-choice-name">Paramedic en route</span>
          <span class="lab-choice-sample">Step 1: ambulance</span>
        </button>
        <button type="button" class="btn btn-secondary lab-choice" aria-pressed="false" data-hf-role="1">
          <span class="lab-choice-name">ER attending physician</span>
          <span class="lab-choice-sample">Step 2: trauma bay</span>
        </button>
        <button type="button" class="btn btn-secondary lab-choice" aria-pressed="false" data-hf-role="2">
          <span class="lab-choice-name">Trauma nurse execution</span>
          <span class="lab-choice-sample">Step 3: bedside</span>
        </button>
      </div>

      <div class="lab-stage" id="hf-stage">
        <div class="lab-compare">
          <div class="lab-col">
            <h3 class="lab-col-title" id="hf-role-title">Paramedic voice input (ambulance rig)</h3>
            <p class="lab-output" id="hf-voice-input">“Unconscious male, mid-40s, wallet ID says Marcus Vance, BP 82/50, laceration left flank, ETA 4 minutes.”</p>
            <p class="lab-reason" id="hf-rbac-note">Snowflake governance: columns tagged PII or PHI are masked by policy, and the app’s role sees only the curated gold layer.</p>
          </div>

          <div class="lab-col">
            <h3 class="lab-col-title">Cortex Agent resolution (1.42M synthetic patients)</h3>
            <p class="lab-output" id="hf-agent-output">Most likely patient 884912 (Marcus Vance); confirm identity. Blood type on file: AB+. Alert: penicillin allergy.</p>
            <p class="lab-reason" id="hf-agent-detail">The identify patient tool narrowed 1.42M synthetic patients step by step, and the whole care team shares the one conversation.</p>
          </div>
        </div>
      </div>

      <script>
        (function() {
          const lab = document.getElementById('healthforce-lab');
          if (!lab) return;
          const roles = [
            {
              title: 'Paramedic voice input (ambulance rig)',
              voice: '“Unconscious male, mid-40s, wallet ID says Marcus Vance, BP 82/50, laceration left flank, ETA 4 minutes.”',
              rbac: 'Snowflake governance: columns tagged PII or PHI are masked by policy, and the app’s role sees only the curated gold layer.',
              out: 'Most likely patient 884912 (Marcus Vance); confirm identity. Blood type on file: AB+. Alert: penicillin allergy.',
              detail: 'The identify patient tool narrowed 1.42M synthetic patients step by step, and the whole care team shares the one conversation.'
            },
            {
              title: 'ER attending physician (trauma bay arrival)',
              voice: '“He’s here. Pull off the gauze and hang blood.”',
              rbac: 'Implicit order: the doctor never says the blood group. The agent already holds the matched patient from the shared conversation.',
              out: 'Order drafted: 2 units packed red cells, AB+, type-specific, warmed. A fresh type and screen is sent too, because a blood type on file is history, not a crossmatch. O-negative is the stopgap if the patient crashes before confirmation.',
              detail: 'The agent reads the blood type from the matched chart, turns “hang blood” into a type-specific order, and says where the blood type came from.'
            },
            {
              title: 'Trauma nurse (bedside administration)',
              voice: '“Confirming unit serial AB-4092 at bedside. Any medication conflicts before we start infusion?”',
              rbac: 'Nurse view: a ready list of what to prepare, drug safety and access.',
              out: 'Ready list: confirm the unit, send a fresh type and screen, and check drug safety against the penicillin allergy on file.',
              detail: 'All three roles work from the one shared conversation with the one agent.'
            }
          ];
          const btns = lab.querySelectorAll('[data-hf-role]');
          btns.forEach(btn => {
            btn.addEventListener('click', () => {
              const r = roles[parseInt(btn.getAttribute('data-hf-role'), 10)];
              if (!r) return;
              btns.forEach(b => {
                b.classList.toggle('active', b === btn);
                b.setAttribute('aria-pressed', String(b === btn));
              });
              document.getElementById('hf-role-title').textContent = r.title;
              document.getElementById('hf-voice-input').textContent = r.voice;
              document.getElementById('hf-rbac-note').textContent = r.rbac;
              document.getElementById('hf-agent-output').textContent = r.out;
              document.getElementById('hf-agent-detail').textContent = r.detail;
            });
          });
        })();
      </script>
    </section>
  `;
}

function renderRecallStormWidget(): string {
  return `
    <section class="interactive-lab" id="recall-lab" aria-labelledby="recall-lab-title">
      <h2 class="title-sub lab-title" id="recall-lab-title">Why consistent isn’t correct: 646,825 tokens against the domain verifier</h2>
      <p class="lab-lead">Switch between the passes to see what one long generation got right across 911 files, and what only a deterministic verifier found.</p>

      <div class="lab-choices" role="group" aria-label="Verification stages">
        <button type="button" class="btn btn-secondary lab-choice active" aria-pressed="true" data-rs-stage="0">
          <span class="lab-choice-name">Pass 1: structural seams</span>
          <span class="lab-choice-sample">646,825 tokens, 911 files</span>
        </button>
        <button type="button" class="btn btn-secondary lab-choice" aria-pressed="false" data-rs-stage="1">
          <span class="lab-choice-name">Pass 2: domain verifier</span>
          <span class="lab-choice-sample">21,459 plan violations found</span>
        </button>
        <button type="button" class="btn btn-secondary lab-choice" aria-pressed="false" data-rs-stage="2">
          <span class="lab-choice-name">Pass 3: repair loop</span>
          <span class="lab-choice-sample">21,284 scheduling mistakes to 0</span>
        </button>
      </div>

      <div class="lab-stage" id="rs-stage">
        <div class="lab-compare">
          <div class="lab-col">
            <h3 class="lab-col-title" id="rs-left-title">Cross-file links: 6,581 of 6,581 resolve</h3>
            <p class="lab-output" id="rs-left-out">911 files in one continued generation, written across 10 continuation hops. The links resolve after a 1 line fix, with 0 argument mismatches across 4,881 calls.</p>
            <p class="lab-reason" id="rs-left-why">Names, imports and signatures lined up across 911 files. The longest passing link is a test at token 641,687 calling a function at token 89,603.</p>
          </div>
          <div class="lab-col">
            <h3 class="lab-col-title" id="rs-right-title">Verifier audit: 21,459 mistakes in the plan</h3>
            <p class="lab-output" id="rs-right-out">21,459 mistakes in the plan the generation produced, mostly people booked at two shelves at once or scheduled outside their shift.</p>
            <p class="lab-reason" id="rs-right-why">Takeaway: million token context gave cross-file coherence. It did not give domain correctness, and a deterministic verifier is what shows the gap.</p>
          </div>
        </div>
      </div>

      <script>
        (function() {
          const lab = document.getElementById('recall-lab');
          if (!lab) return;
          const stages = [
            {
              lTitle: 'Cross-file links: 6,581 of 6,581 resolve',
              lOut: '911 files in one continued generation, written across 10 continuation hops. The links resolve after a 1 line fix, with 0 argument mismatches across 4,881 calls.',
              lWhy: 'Names, imports and signatures lined up across 911 files. The longest passing link is a test at token 641,687 calling a function at token 89,603.',
              rTitle: 'Verifier audit: 21,459 mistakes in the plan',
              rOut: '21,459 mistakes in the plan the generation produced, mostly people booked at two shelves at once or scheduled outside their shift.',
              rWhy: 'Takeaway: million token context gave cross-file coherence. It did not give domain correctness, and a deterministic verifier is what shows the gap.'
            },
            {
              lTitle: 'What the verifier found in the plan',
              lOut: 'Mostly people booked at two shelves at once or scheduled outside their shift, even though every name, import and signature lined up.',
              lWhy: 'Coherence is not correctness. They are separate axes, and only a check against real world constraints shows the gap.',
              rTitle: 'What the plan has to meet',
              rOut: 'Find every Red No. 3 product, ignore the 483 look-alikes, double book no one, keep everyone inside their shift, and fit the returns on the trucks.',
              rWhy: 'Half the failures were held out of what the repair agent could see, so unseen stores show whether a fix holds.'
            },
            {
              lTitle: 'Managed agent as the repair loop',
              lOut: 'A managed agent works on one failing file at a time, with half the failures held out of what it can see. Everything is re-scored locally.',
              lWhy: 'Verification is the product. The generation took minutes, and the verifier is what made it trustworthy.',
              rTitle: 'Result: scheduling mistakes 21,284 to 0',
              rOut: 'Scheduling mistakes fell from 21,284 to 0, including 10,143 to 0 in stores the agent never saw. Not every job worked: the v2 label matching and baseline rules attempts were not fixed.',
              rWhy: 'Publish the failures too. An agent that over-corrects is a real failure mode.'
            }
          ];
          const btns = lab.querySelectorAll('[data-rs-stage]');
          btns.forEach(btn => {
            btn.addEventListener('click', () => {
              const s = stages[parseInt(btn.getAttribute('data-rs-stage'), 10)];
              if (!s) return;
              btns.forEach(b => {
                b.classList.toggle('active', b === btn);
                b.setAttribute('aria-pressed', String(b === btn));
              });
              document.getElementById('rs-left-title').textContent = s.lTitle;
              document.getElementById('rs-left-out').textContent = s.lOut;
              document.getElementById('rs-left-why').textContent = s.lWhy;
              document.getElementById('rs-right-title').textContent = s.rTitle;
              document.getElementById('rs-right-out').textContent = s.rOut;
              document.getElementById('rs-right-why').textContent = s.rWhy;
            });
          });
        })();
      </script>
    </section>
  `;
}

function renderTextToSqlWidget(): string {
  return `
    <section class="interactive-lab" id="sql-agent-lab" aria-labelledby="sql-agent-lab-title">
      <h2 class="title-sub lab-title" id="sql-agent-lab-title">Trace a question through the dual-model text-to-SQL pipeline</h2>
      <p class="lab-lead">Pick a question to see the SQL the first model writes, the boundary that checks it, and the answer the second model gives.</p>

      <div class="lab-choices" role="group" aria-label="Sample natural language database queries">
        <button type="button" class="btn btn-secondary lab-choice active" aria-pressed="true" data-sql-q="0">
          <span class="lab-choice-name">Blog metrics</span>
          <span class="lab-choice-sample">“How many comments did the blog get today?”</span>
        </button>
        <button type="button" class="btn btn-secondary lab-choice" aria-pressed="false" data-sql-q="1">
          <span class="lab-choice-name">Safety guardrail</span>
          <span class="lab-choice-sample"><code>DROP TABLE comments; --</code></span>
        </button>
      </div>

      <div class="lab-stage" id="sql-stage">
        <div class="lab-compare">
          <div class="lab-col">
            <h3 class="lab-col-title" id="sql-step1-title">1. Qwen tool-caller and read-only boundary</h3>
            <p class="lab-output" id="sql-query-out"><code>SELECT COUNT(*) FROM comments WHERE created_at::date = CURRENT_DATE</code></p>
            <p class="lab-reason" id="sql-guard-why">Boundary check: the validator allows only SELECT or WITH, blocks forbidden keywords, adds LIMIT 100 when a query has none, and runs as the read-only Postgres user readonly_agent. Connections time out after 5 seconds.</p>
          </div>
          <div class="lab-col">
            <h3 class="lab-col-title" id="sql-step2-title">2. Gemma conversational synthesis</h3>
            <p class="lab-output" id="sql-answer-out">“Your blog received 12 comments today.”</p>
            <p class="lab-reason" id="sql-answer-why">Replaced a five step SSH, kubectl exec and psql ritual with one question, answered in about 4 to 6 seconds on my own hardware.</p>
          </div>
        </div>
      </div>

      <script>
        (function() {
          const lab = document.getElementById('sql-agent-lab');
          if (!lab) return;
          const items = [
            {
              qOut: "SELECT COUNT(*) FROM comments WHERE created_at::date = CURRENT_DATE",
              qCode: true,
              qWhy: 'Boundary check: the validator allows only SELECT or WITH, blocks forbidden keywords, adds LIMIT 100 when a query has none, and runs as the read-only Postgres user readonly_agent. Connections time out after 5 seconds.',
              s2Title: '2. Gemma conversational synthesis',
              aOut: '“Your blog received 12 comments today.”',
              aWhy: 'Replaced a five step SSH, kubectl exec and psql ritual with one question, answered in about 4 to 6 seconds on my own hardware.'
            },
            {
              qOut: 'Blocked by the SQL boundary: the query is not a SELECT, and DROP is a forbidden keyword. It never reaches the database.',
              qCode: false,
              qWhy: 'Defense in depth: even if the validator missed it, the read-only database user readonly_agent lacks the permissions to run a DROP TABLE.',
              s2Title: '2. Safe refusal response',
              aOut: '“I only have read-only access to query metrics and cannot modify or drop tables.”',
              aWhy: 'The worst case is a slow SELECT that times out.'
            }
          ];
          const btns = lab.querySelectorAll('[data-sql-q]');
          btns.forEach(btn => {
            btn.addEventListener('click', () => {
              const item = items[parseInt(btn.getAttribute('data-sql-q'), 10)];
              if (!item) return;
              btns.forEach(b => {
                b.classList.toggle('active', b === btn);
                b.setAttribute('aria-pressed', String(b === btn));
              });
              // SQL is the only text set in a code element.
              const out = document.getElementById('sql-query-out');
              out.textContent = '';
              if (item.qCode) {
                const code = document.createElement('code');
                code.textContent = item.qOut;
                out.appendChild(code);
              } else {
                out.textContent = item.qOut;
              }
              document.getElementById('sql-guard-why').textContent = item.qWhy;
              document.getElementById('sql-step2-title').textContent = item.s2Title;
              document.getElementById('sql-answer-out').textContent = item.aOut;
              document.getElementById('sql-answer-why').textContent = item.aWhy;
            });
          });
        })();
      </script>
    </section>
  `;
}
