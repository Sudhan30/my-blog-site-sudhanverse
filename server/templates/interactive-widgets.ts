import type { Post } from "../lib/posts";

/**
 * The open source release banner is retired. The export stays so the old
 * post page still compiles; it renders nothing.
 */
export function renderPostInteractiveBanner(_post: Post): string {
  return "";
}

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
        <p class="lab-note">Tap a real dictation below to watch how BabbleScribe’s updated cleanup instructions and shape-aware negation guardrail handle mid sentence corrections without losing true negations.</p>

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
              <h3 class="lab-col-title">Before v0.15.0 (11/21 applied)</h3>
              <p class="lab-output" id="bf-old-output">“Hey, can we schedule a meeting in 20 minutes? No, no. 10 minutes.”</p>
              <p class="lab-reason" id="bf-old-reason"><span class="lab-verdict lab-fail">Why it failed:</span> Conflicting prompt clauses said “never remove words” and “preserve every number”, so cautious models kept both 20 and 10.</p>
            </div>

            <div class="lab-col">
              <h3 class="lab-col-title">Faithful cleanup with guardrail (62/63)</h3>
              <p class="lab-output" id="bf-new-output">“Hey, can we schedule a meeting in 10 minutes?”</p>
              <p class="lab-reason" id="bf-new-reason"><span class="lab-verdict lab-pass">Guardrail pass:</span> Recognizes spoken repair (“No, no. 10 minutes”), drops superseded number 20, and verifies no invented numbers or dropped negations.</p>
            </div>
          </div>
        </div>
      </div>

      <div class="lab-panel" role="tabpanel" id="bf-panel-routing" aria-labelledby="bf-tab-routing" data-bf-panel="routing">
        <p class="lab-note">Simulate network conditions or turn on the hardware-enforced privacy switch, <strong>“Phone and my server only”</strong>, to see how BabbleScribe routes your voice across providers.</p>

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
            <p class="lab-reason">Whisper large-v3, a tuned speech model and local Gemma cleanup over a verified LAN or Tailscale IP.</p>
          </li>

          <li class="lab-node" data-node="cloud">
            <h3 class="lab-col-title"><span class="lab-node-step">Priority 2:</span> BYO cloud key</h3>
            <p class="lab-node-state" id="bf-badge-cloud">Standby fallback</p>
            <p class="lab-reason">Direct to Groq, OpenAI or OpenRouter with a Keystore key. No middleman of mine.</p>
          </li>

          <li class="lab-node" data-node="phone">
            <h3 class="lab-col-title"><span class="lab-node-step">Priority 3:</span> On-phone model</h3>
            <p class="lab-node-state" id="bf-badge-phone">Offline ready</p>
            <p class="lab-reason">Local Whisper, Parakeet or Moonshine (about 100 MB). Runs 100% offline on Android ARM64.</p>
          </li>
        </ol>

        <p class="lab-trace" id="bf-route-status" role="status" aria-live="polite">
          <strong>Route trace:</strong> Audio streamed to <strong>Home GPU server</strong> (verified private LAN or Tailscale IP). Transcribed and polished locally. Saved to encrypted on-device history.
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
              oldWhy: 'Conflicting prompt clauses said “never remove words” and “preserve every number”, so cautious models kept both 20 and 10.',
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
              oldTag: 'Why it failed:', oldKind: 'fail',
              oldWhy: 'Tamil correction marker (“இல்ல” / illa) was treated as a literal negation and kept alongside both timestamps.',
              newOut: '“நாளைக்கு காலைல 10 மணிக்கு call பண்ணு.”',
              newTag: 'Guardrail pass:', newKind: 'pass',
              newWhy: 'Recognizes Tamil self-correction marker (“இல்ல 10 மணிக்கு”) and cleanly outputs the corrected 10 AM time.'
            },
            {
              raw: '“Not 20, but 10 people came to the review, and there is no problem.”',
              oldOut: '“Not 20, but 10 people came to the review, and there is no problem.” (17/17 kept)',
              oldTag: 'Look-alike test:', oldKind: '',
              oldWhy: 'Contrastive phrasing (“Not 20, but 10”) is not a spoken slip. Both numbers and the negation must survive untouched.',
              newOut: '“Not 20, but 10 people came to the review, and there is no problem.” (51/51 kept)',
              newTag: 'Guardrail pass:', newKind: 'pass',
              newWhy: 'Preserves both numbers in contrastive statements and strictly blocks any model output that drops “not” or “no problem”.'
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
              statusEl.innerHTML = '<strong>Route trace:</strong> Audio streamed to <strong>Home GPU server</strong> (verified private LAN or Tailscale IP). Transcribed and polished locally. Saved to encrypted on-device history.';
            } else if (simState === 'server-busy') {
              nodeServer.classList.add('skipped-route');
              badgeServer.textContent = 'Busy or unreachable';
              if (privateOnly) {
                nodeCloud.classList.add('blocked-route');
                badgeCloud.textContent = 'Blocked (privacy switch)';
                nodePhone.classList.add('active-route');
                badgePhone.textContent = 'Active fallback';
                statusEl.innerHTML = '<strong>Route trace:</strong> Home GPU server unreachable. Cloud skipped because <strong>“Phone and my server only”</strong> is on. Handed off to <strong>On-phone model</strong> (zero bytes left the device).';
              } else {
                nodeCloud.classList.add('active-route');
                badgeCloud.textContent = 'Active fallback';
                badgePhone.textContent = 'Standby fallback';
                statusEl.innerHTML = '<strong>Route trace:</strong> Home GPU server busy. Automatically failed over to <strong>BYO cloud key</strong>. Notified user in 1 line which provider handled the dictation.';
              }
            } else if (simState === 'offline') {
              nodeServer.classList.add('skipped-route');
              nodeCloud.classList.add(privateOnly ? 'blocked-route' : 'skipped-route');
              nodePhone.classList.add('active-route');
              badgeServer.textContent = 'Offline';
              badgeCloud.textContent = privateOnly ? 'Blocked (privacy switch)' : 'Offline';
              badgePhone.textContent = 'Active (100% offline)';
              statusEl.innerHTML = '<strong>Route trace:</strong> Network offline. <strong>On-phone model</strong> (Whisper or Parakeet) transcribes locally on Android ARM64. Encrypted in SQLCipher and Keystore.';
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
      <p class="lab-lead">Click through the three clinical roles to see how a single Snowflake Cortex Agent tracks the same trauma patient across 1.42M synthetic records while enforcing role-specific RBAC masking.</p>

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
            <h3 class="lab-col-title" id="hf-role-title">Paramedic voice input (Unit 42)</h3>
            <p class="lab-output" id="hf-voice-input">“Unconscious male, mid-40s, wallet ID says Marcus Vance, BP 82/50, laceration left flank, ETA 4 minutes.”</p>
            <p class="lab-reason" id="hf-rbac-note">Snowflake governance: Paramedic role sees allergies, blood type and active meds; SSN and billing fields are masked by Snowflake masking policy.</p>
          </div>

          <div class="lab-col">
            <h3 class="lab-col-title">Cortex Agent resolution (1.42M Synthea records)</h3>
            <p class="lab-output" id="hf-agent-output">Matched patient 884912 (Marcus Vance). Blood type: AB+. Alert: penicillin allergy. Pre-staged trauma bay 2.</p>
            <p class="lab-reason" id="hf-agent-detail">Cortex Search and the SQL tool resolved patient identity in &lt;1.2s and shared live session state with the incoming ER team.</p>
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
              rbac: 'Snowflake governance: Paramedic role sees allergies, blood type and active meds; SSN and billing fields are dynamically masked.',
              out: 'Matched patient 884912 (Marcus Vance). Blood type: AB+. Alert: penicillin allergy. Pre-staged trauma bay 2.',
              detail: 'Cortex Search and the SQL tool resolved patient identity across 1.42M synthetic records and opened the shared clinical handoff thread.'
            },
            {
              title: 'ER attending physician (trauma bay arrival)',
              voice: '“He’s here. Pull off the gauze and hang blood.”',
              rbac: 'Zero-repetition handoff: The doctor never says the patient’s name or blood group. The agent binds to the active trauma bay 2 context.',
              out: 'Verified order prepared: 2 units AB+ packed RBC. Stat type and crossmatch. Contradiction check: clear.',
              detail: 'The Cortex Agent pulls AB+ from the matched Synthea chart and translates “hang blood” into a structured, type-specific transfusion order.'
            },
            {
              title: 'Trauma nurse (bedside administration)',
              voice: '“Confirming unit serial AB-4092 at bedside. Any medication conflicts before we start infusion?”',
              rbac: 'Closed-loop verification: The nurse sees exact unit compatibility, dosage checklist, and allergy blocks in real time.',
              out: 'Infusion verified: AB+ compatible. Ceftriaxone flagged (penicillin cross-reactivity warning), switched to aztreonam.',
              detail: 'All three roles operated on one shared patient state in Snowflake without a single manual chart re-lookup.'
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
      <p class="lab-lead">Switch between the raw 911-file generation and the deterministic verifier passes to see what long-context models get right, and where silent arithmetic and domain drift hides.</p>

      <div class="lab-choices" role="group" aria-label="Verification stages">
        <button type="button" class="btn btn-secondary lab-choice active" aria-pressed="true" data-rs-stage="0">
          <span class="lab-choice-name">Pass 1: structural seams</span>
          <span class="lab-choice-sample">646,825 tokens, 911 files</span>
        </button>
        <button type="button" class="btn btn-secondary lab-choice" aria-pressed="false" data-rs-stage="1">
          <span class="lab-choice-name">Pass 2: domain verifier</span>
          <span class="lab-choice-sample">21,459 constraint failures found</span>
        </button>
        <button type="button" class="btn btn-secondary lab-choice" aria-pressed="false" data-rs-stage="2">
          <span class="lab-choice-name">Pass 3: closed-loop fix</span>
          <span class="lab-choice-sample">Verified AB 418 overnight pull</span>
        </button>
      </div>

      <div class="lab-stage" id="rs-stage">
        <div class="lab-compare">
          <div class="lab-col">
            <h3 class="lab-col-title" id="rs-left-title">Cross-file structural integrity: 100%</h3>
            <p class="lab-output" id="rs-left-out">911 files generated in one continuous run. Every import, schema key, and store ID cross-reference resolved cleanly.</p>
            <p class="lab-reason" id="rs-left-why">Long-context strength: Gemini kept naming conventions, JSON schemas, and TypeScript interfaces coherent across 646K tokens.</p>
          </div>
          <div class="lab-col">
            <h3 class="lab-col-title" id="rs-right-title">Verifier audit: hidden domain drift</h3>
            <p class="lab-output" id="rs-right-out">21,459 domain and arithmetic violations detected across shift capacities, hidden E127/erythrosine aliases, and quarantine bin limits.</p>
            <p class="lab-reason" id="rs-right-why">Takeaway: Long-context generation gives you architectural coherence, but deterministic verifiers are mandatory for physical and regulatory constraints.</p>
          </div>
        </div>
      </div>

      <script>
        (function() {
          const lab = document.getElementById('recall-lab');
          if (!lab) return;
          const stages = [
            {
              lTitle: 'Cross-file structural integrity: 100%',
              lOut: '911 files generated in one continuous run. Every import, schema key, and store ID cross-reference resolved cleanly.',
              lWhy: 'Long-context strength: Gemini kept naming conventions, JSON schemas, and TypeScript interfaces coherent across 646K tokens.',
              rTitle: 'Verifier audit: hidden domain drift',
              rOut: '21,459 domain and arithmetic violations detected across shift capacities, hidden E127/erythrosine aliases, and quarantine bin limits.',
              rWhy: 'Takeaway: Long-context generation gives you architectural coherence, but deterministic verifiers are mandatory for regulatory compliance.'
            },
            {
              lTitle: 'What the model missed inside valid JSON',
              lOut: 'Ingredient alias blindness (Red 3 hidden as FD&C Red No. 3, Erythrosine or E127) and overnight clerk minutes exceeding shift length.',
              lWhy: 'A model optimizing for plausible structure writes plans that look valid to a linter while overflowing physical store labor capacity.',
              rTitle: 'Deterministic verifier breakdown',
              rOut: 'Checked every SKU ingredient tree, shelf-pull minute budget, disposal manifest weight, and sign-off dependency graph.',
              rWhy: 'Every single violation was pinpointed with file, store ID, SKU, and exact constraint delta.'
            },
            {
              lTitle: 'Generator and verifier loop',
              lOut: 'Feed structured verifier counterexamples back into the compliance engine rather than trusting one-shot prose.',
              lWhy: 'Pairing million-token context with a fast formal or programmatic checker turns impressive demos into trustworthy engineering.',
              rTitle: 'Result: audit-grade overnight recall',
              rOut: 'Zero unpulled Red No. 3 SKUs. Shift labor balanced across overnight crews. Complete chain-of-custody quarantine logs.',
              rWhy: 'Consistent plus verified is production ready.'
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
          <span class="lab-choice-sample">“How many comments and likes did we get this week?”</span>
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
            <p class="lab-output" id="sql-query-out"><code>SELECT COUNT(*) AS likes FROM likes WHERE created_at &gt;= NOW() - INTERVAL '7 days';</code></p>
            <p class="lab-reason" id="sql-guard-why">Boundary check: AST validator enforces SELECT-only, injects LIMIT 100, and executes under read-only Postgres role (readonly_agent) with 5s timeout.</p>
          </div>
          <div class="lab-col">
            <h3 class="lab-col-title" id="sql-step2-title">2. Gemma conversational synthesis</h3>
            <p class="lab-output" id="sql-answer-out">“In the last 7 days, your blog received 14 new likes and 6 approved reader comments, led by the BabbleScribe launch post.”</p>
            <p class="lab-reason" id="sql-answer-why">Replaced a 5-step SSH, kubectl exec, psql ritual with a 2-second natural language answer running 100% on local homelab GPU.</p>
          </div>
        </div>
      </div>

      <script>
        (function() {
          const lab = document.getElementById('sql-agent-lab');
          if (!lab) return;
          const items = [
            {
              qOut: "SELECT COUNT(*) AS likes FROM likes WHERE created_at >= NOW() - INTERVAL '7 days';",
              qCode: true,
              qWhy: 'Boundary check: Validator enforces SELECT-only, injects LIMIT 100, and executes under read-only Postgres role (readonly_agent) with 5s timeout.',
              s2Title: '2. Gemma conversational synthesis',
              aOut: '“In the last 7 days, your blog received 14 new likes and 6 approved reader comments, led by the BabbleScribe launch post.”',
              aWhy: 'Replaced a 5-step SSH, kubectl exec, psql ritual with a 2-second natural language answer running 100% on local homelab GPU.'
            },
            {
              qOut: 'Blocked by the SQL boundary: Mutating keyword ‘DROP’ rejected before database connection.',
              qCode: false,
              qWhy: 'Defense in depth: Even if the regex or AST guard were bypassed, the database role ‘readonly_agent’ has zero write or DDL privileges on blog_db.',
              s2Title: '2. Safe refusal response',
              aOut: '“I only have read-only access to query metrics and cannot modify or drop tables.”',
              aWhy: 'Zero risk of accidental or prompt-injected data loss.'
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
