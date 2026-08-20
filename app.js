/* ==========================================================
   MOTOKA CONNECT — demo app logic
   Everything lives in memory (no backend). Reloading the page
   resets the marketplace back to its starting state — that's
   expected for a student demo, and is called out in the README.
   ========================================================== */

// ---------- sample data ----------

const DEALERS = [
  { id: 'd1', name: 'Lagos Prime Motors', city: 'Lekki, Lagos', bio: 'Certified used imports, 8 years in the Lekki corridor.', fundingGoal: 6000000, returnRate: 0.14 },
  { id: 'd2', name: 'Sunrise Auto Ibadan', city: 'Ibadan, Oyo', bio: 'Family-run dealership specializing in mid-range sedans.', fundingGoal: 4000000, returnRate: 0.11 },
  { id: 'd3', name: 'Innoson Direct Enugu', city: 'Enugu', bio: 'Official reseller for Innoson Vehicle Manufacturing.', fundingGoal: 5000000, returnRate: 0.13 },
  { id: 'd4', name: 'Abuja Premium Rides', city: 'Wuse, Abuja', bio: 'Luxury and executive vehicles for the Abuja market.', fundingGoal: 8000000, returnRate: 0.16 }
];

let CARS = [
  { id: 'c1', dealerId: 'd1', year: 2019, make: 'Toyota', model: 'Camry', type: 'Sedan', askingPrice: 8500000, status: 'available' },
  { id: 'c2', dealerId: 'd1', year: 2020, make: 'Toyota', model: 'Hilux', type: 'Pickup', askingPrice: 13200000, status: 'available' },
  { id: 'c3', dealerId: 'd2', year: 2018, make: 'Honda', model: 'Accord', type: 'Sedan', askingPrice: 6300000, status: 'available' },
  { id: 'c4', dealerId: 'd2', year: 2021, make: 'Hyundai', model: 'Elantra', type: 'Sedan', askingPrice: 7100000, status: 'available' },
  { id: 'c5', dealerId: 'd3', year: 2023, make: 'Innoson', model: 'G5 SUV', type: 'SUV', askingPrice: 15800000, status: 'available' },
  { id: 'c6', dealerId: 'd3', year: 2022, make: 'Innoson', model: 'Umu Ada', type: 'Hatchback', askingPrice: 5200000, status: 'available' },
  { id: 'c7', dealerId: 'd4', year: 2020, make: 'Mercedes-Benz', model: 'C300', type: 'Sedan', askingPrice: 21500000, status: 'available' },
  { id: 'c8', dealerId: 'd4', year: 2019, make: 'Lexus', model: 'RX350', type: 'SUV', askingPrice: 24800000, status: 'available' },
  { id: 'c9', dealerId: 'd1', year: 2021, make: 'Kia', model: 'Sportage', type: 'SUV', askingPrice: 11600000, status: 'available' },
  { id: 'c10', dealerId: 'd2', year: 2022, make: 'Ford', model: 'Explorer', type: 'SUV', askingPrice: 17300000, status: 'available' }
];

let negotiations = [];   // {id, carId, buyerName, messages:[], round, status}
let transactions = [];   // {id, carId, dealerId, finalPrice, timestamp}
let investments = [];    // {id, investorId, dealerId, amount, timestamp}
let payouts = [];        // {id, investorId, dealerId, amount, timestamp, note}

const INVESTOR = { id: 'inv1', name: 'You (Investor)', wallet: 5000000 };
const BUYER_NAME = 'You (Buyer)';

let state = {
  role: 'buyer',
  dealerViewId: 'd1',
  buyerFilters: { type: 'all', search: '' },
  activeThreadCarId: null
};

let idCounter = 1;
function nextId(prefix) { return `${prefix}-${idCounter++}`; }

// ---------- helpers ----------

function naira(n) {
  return '\u20A6' + Math.round(n).toLocaleString('en-NG');
}

function dealerName(id) {
  const d = DEALERS.find(x => x.id === id);
  return d ? d.name : 'Unknown dealer';
}

function carRaisedForDealer(dealerId) {
  return investments.filter(i => i.dealerId === dealerId).reduce((sum, i) => sum + i.amount, 0);
}

function costBasis(askingPrice) {
  return askingPrice * 0.78;
}

// ---------- negotiation engine ----------

function getThreadForCar(carId) {
  return negotiations.find(n => n.carId === carId && n.status === 'open');
}

function startOrGetThread(carId) {
  let thread = getThreadForCar(carId);
  if (!thread) {
    thread = { id: nextId('neg'), carId, buyerName: BUYER_NAME, messages: [], round: 0, status: 'open' };
    negotiations.push(thread);
  }
  return thread;
}

function submitBuyerOffer(carId, offerAmount) {
  const car = CARS.find(c => c.id === carId);
  const thread = startOrGetThread(carId);
  thread.round += 1;
  thread.messages.push({ by: 'buyer', amount: offerAmount, round: thread.round });

  car.status = 'negotiating';

  const asking = car.askingPrice;

  if (offerAmount >= asking * 0.95) {
    // dealer accepts
    thread.messages.push({ by: 'dealer', amount: offerAmount, round: thread.round, text: 'Deal accepted.' });
    closeDeal(thread, car, offerAmount, 'accepted');
    return;
  }

  if (thread.round >= 4) {
    // final round, dealer holds firm — buyer must accept last counter or walk away
    const holdPrice = Math.round((offerAmount + asking) / 2 / 1000) * 1000;
    thread.messages.push({ by: 'dealer', amount: holdPrice, round: thread.round, text: 'Final offer — take it or leave it.' });
    thread.finalOffer = holdPrice;
    return;
  }

  // counter: split the difference, round to nearest 1,000
  const counter = Math.round((offerAmount + asking) / 2 / 1000) * 1000;
  thread.messages.push({ by: 'dealer', amount: counter, round: thread.round, text: 'Countering.' });
  thread.finalOffer = counter;
}

function acceptDealerOffer(carId) {
  const car = CARS.find(c => c.id === carId);
  const thread = getThreadForCar(carId);
  if (!thread || thread.finalOffer == null) return;
  closeDeal(thread, car, thread.finalOffer, 'accepted');
}

function walkAway(carId) {
  const car = CARS.find(c => c.id === carId);
  const thread = getThreadForCar(carId);
  if (!thread) return;
  thread.status = 'rejected';
  car.status = 'available';
}

function closeDeal(thread, car, finalPrice, outcome) {
  thread.status = outcome;
  car.status = 'sold';
  car.finalPrice = finalPrice;

  const tx = { id: nextId('tx'), carId: car.id, dealerId: car.dealerId, finalPrice, timestamp: Date.now() };
  transactions.push(tx);

  // distribute investor payouts for this dealer
  const raised = carRaisedForDealer(car.dealerId);
  const profit = Math.max(0, finalPrice - costBasis(car.askingPrice));
  const investorPool = profit * 0.30;

  if (raised > 0 && investorPool > 0) {
    investments.filter(i => i.dealerId === car.dealerId).forEach(inv => {
      const share = inv.amount / raised;
      const payoutAmount = Math.round(investorPool * share);
      if (payoutAmount > 0) {
        payouts.push({ id: nextId('po'), investorId: inv.investorId, dealerId: car.dealerId, amount: payoutAmount, timestamp: Date.now(), carLabel: `${car.year} ${car.make} ${car.model}` });
        if (inv.investorId === INVESTOR.id) INVESTOR.wallet += payoutAmount;
      }
    });
  }
}

// ---------- investing ----------

function invest(dealerId, amount) {
  if (!amount || amount <= 0) return { ok: false, message: 'Enter an amount greater than zero.' };
  if (amount > INVESTOR.wallet) return { ok: false, message: 'That is more than your available wallet balance.' };

  INVESTOR.wallet -= amount;
  investments.push({ id: nextId('inv'), investorId: INVESTOR.id, dealerId, amount, timestamp: Date.now() });
  return { ok: true };
}

// ---------- rendering ----------

const app = document.getElementById('app');
const walletValue = document.getElementById('walletValue');
const ledgerList = document.getElementById('ledgerList');
const modalBackdrop = document.getElementById('modalBackdrop');
const modal = document.getElementById('modal');

function render() {
  renderWalletPill();
  if (state.role === 'buyer') renderBuyerView();
  else if (state.role === 'dealer') renderDealerView();
  else renderInvestorView();
  renderLedger();
}

function renderWalletPill() {
  if (state.role === 'buyer') walletValue.textContent = BUYER_NAME;
  else if (state.role === 'dealer') walletValue.textContent = dealerName(state.dealerViewId);
  else walletValue.textContent = `${INVESTOR.name} · ${naira(INVESTOR.wallet)}`;
}

// ----- buyer view -----

function renderBuyerView() {
  const types = ['all', ...new Set(CARS.map(c => c.type))];
  const filtered = CARS.filter(c => {
    const typeOk = state.buyerFilters.type === 'all' || c.type === state.buyerFilters.type;
    const searchOk = (c.make + ' ' + c.model).toLowerCase().includes(state.buyerFilters.search.toLowerCase());
    return typeOk && searchOk;
  });

  app.innerHTML = `
    <div class="section-head">
      <div>
        <h2>Browse cars</h2>
        <p>Pick a car, name your price, and see how far the dealer is willing to move.</p>
      </div>
    </div>
    <div class="filter-bar">
      <select id="typeFilter">
        ${types.map(t => `<option value="${t}" ${state.buyerFilters.type === t ? 'selected' : ''}>${t === 'all' ? 'All types' : t}</option>`).join('')}
      </select>
      <input id="searchFilter" type="text" placeholder="Search make or model..." value="${state.buyerFilters.search}">
    </div>
    <div class="card-grid">
      ${filtered.map(carCardHtml).join('') || '<p class="ledger-empty">No cars match that search.</p>'}
    </div>
  `;

  document.getElementById('typeFilter').addEventListener('change', e => {
    state.buyerFilters.type = e.target.value;
    renderBuyerView();
  });
  document.getElementById('searchFilter').addEventListener('input', e => {
    state.buyerFilters.search = e.target.value;
    renderBuyerView();
  });

  filtered.forEach(car => {
    const btn = document.getElementById(`negotiate-${car.id}`);
    if (btn) btn.addEventListener('click', () => openNegotiationModal(car.id));
  });
}

function carCardHtml(car) {
  const thread = getThreadForCar(car.id);
  const statusLabel = car.status === 'sold' ? 'Sold' : car.status === 'negotiating' ? 'Negotiating' : 'Available';
  const btnLabel = car.status === 'sold' ? 'Sold' : thread ? 'Continue negotiation' : 'Start negotiation';
  const disabled = car.status === 'sold' ? 'disabled' : '';

  return `
    <div class="car-card">
      <span class="type-tag">${car.type}</span>
      <h3>${car.year} ${car.make} ${car.model}</h3>
      <p class="dealer-line">${dealerName(car.dealerId)}</p>
      <div class="price-row">${naira(car.askingPrice)}</div>
      <span class="status-chip ${car.status}">${statusLabel}</span>
      <button class="btn btn-gold" id="negotiate-${car.id}" ${disabled}>${btnLabel}</button>
    </div>
  `;
}

// ----- negotiation modal -----

function openNegotiationModal(carId) {
  state.activeThreadCarId = carId;
  renderModal();
  modalBackdrop.classList.add('open');
}

function closeModal() {
  modalBackdrop.classList.remove('open');
  state.activeThreadCarId = null;
}

function renderModal() {
  const carId = state.activeThreadCarId;
  const car = CARS.find(c => c.id === carId);
  const thread = getThreadForCar(carId) || negotiations.find(n => n.carId === carId);

  const asking = car.askingPrice;
  const lastOffer = thread && thread.messages.length ? [...thread.messages].reverse().find(m => m.by === 'buyer').amount : Math.round(asking * 0.7);
  const gap = Math.max(0, asking - lastOffer);
  const pct = Math.min(100, Math.max(0, (lastOffer / asking) * 100));

  const closed = car.status === 'sold';
  const rejected = thread && thread.status === 'rejected';

  modal.innerHTML = `
    <button class="modal-close" id="modalCloseBtn" aria-label="Close">&times;</button>
    <h3>${car.year} ${car.make} ${car.model}</h3>
    <p class="modal-sub">${dealerName(car.dealerId)} &middot; Asking ${naira(asking)}</p>

    <div class="negotiation-meter">
      <div class="meter-track">
        <div class="meter-fill" style="width:${pct}%"></div>
        <div class="meter-marker" style="left:${pct}%"></div>
      </div>
      <div class="meter-labels">
        <span>Offer</span>
        <span>Gap: <strong>${naira(gap)}</strong></span>
        <span>Ask</span>
      </div>
    </div>

    <div class="thread-log">
      ${thread && thread.messages.length
        ? thread.messages.map(m => `
          <div class="msg ${m.by}">
            <span class="msg-round">Round ${m.round} &middot; ${m.by === 'buyer' ? 'You' : dealerName(car.dealerId)}</span>
            ${m.text ? m.text + ' ' : ''}${naira(m.amount)}
          </div>
        `).join('')
        : '<p class="ledger-empty">No offers yet — make the first move.</p>'}
    </div>

    ${closed ? `<div class="deal-result accepted">Deal closed at ${naira(car.finalPrice)}.</div>` : ''}
    ${rejected ? `<div class="deal-result rejected">Negotiation ended without a deal.</div>` : ''}

    ${!closed && !rejected ? `
      <div class="modal-actions">
        <input type="number" id="offerInput" placeholder="Your offer (₦)" min="0">
        <button class="btn btn-gold" id="sendOfferBtn">Send offer</button>
      </div>
      ${thread && thread.finalOffer != null ? `
        <div class="modal-actions">
          <button class="btn btn-primary" id="acceptBtn">Accept dealer's ${naira(thread.finalOffer)}</button>
          <button class="btn btn-outline" id="walkBtn">Walk away</button>
        </div>
      ` : ''}
    ` : ''}
  `;

  document.getElementById('modalCloseBtn').addEventListener('click', closeModal);

  const sendBtn = document.getElementById('sendOfferBtn');
  if (sendBtn) {
    sendBtn.addEventListener('click', () => {
      const val = parseFloat(document.getElementById('offerInput').value);
      if (!val || val <= 0) return;
      submitBuyerOffer(carId, val);
      renderModal();
      render();
    });
  }

  const acceptBtn = document.getElementById('acceptBtn');
  if (acceptBtn) {
    acceptBtn.addEventListener('click', () => {
      acceptDealerOffer(carId);
      renderModal();
      render();
    });
  }

  const walkBtn = document.getElementById('walkBtn');
  if (walkBtn) {
    walkBtn.addEventListener('click', () => {
      walkAway(carId);
      closeModal();
      render();
    });
  }
}

// ----- dealer view -----

function renderDealerView() {
  const dealerId = state.dealerViewId;
  const myCars = CARS.filter(c => c.dealerId === dealerId);
  const inventoryValue = myCars.filter(c => c.status !== 'sold').reduce((s, c) => s + c.askingPrice, 0);
  const activeNegotiations = negotiations.filter(n => n.status === 'open' && myCars.some(c => c.id === n.carId));
  const raised = carRaisedForDealer(dealerId);
  const soldCount = myCars.filter(c => c.status === 'sold').length;

  app.innerHTML = `
    <div class="section-head">
      <div>
        <h2>Dealer dashboard</h2>
        <p>Track inventory, live negotiations, and capital raised from investors.</p>
      </div>
      <select id="dealerSelect">
        ${DEALERS.map(d => `<option value="${d.id}" ${d.id === dealerId ? 'selected' : ''}>${d.name}</option>`).join('')}
      </select>
    </div>

    <div class="stat-grid">
      <div class="stat-card"><div class="stat-label">Inventory value</div><div class="stat-value">${naira(inventoryValue)}</div></div>
      <div class="stat-card"><div class="stat-label">Active negotiations</div><div class="stat-value">${activeNegotiations.length}</div></div>
      <div class="stat-card"><div class="stat-label">Capital raised</div><div class="stat-value">${naira(raised)}</div></div>
      <div class="stat-card"><div class="stat-label">Cars sold</div><div class="stat-value">${soldCount}</div></div>
    </div>

    <h3 style="margin-bottom:14px;">Live negotiations</h3>
    ${activeNegotiations.length ? activeNegotiations.map(n => {
      const car = CARS.find(c => c.id === n.carId);
      const lastMsg = n.messages[n.messages.length - 1];
      return `
        <div class="thread-row">
          <div class="thread-meta"><strong>${car.year} ${car.make} ${car.model}</strong> &middot; ${n.buyerName} &middot; round ${n.round}</div>
          <div class="thread-meta">Last: ${naira(lastMsg.amount)}</div>
        </div>
      `;
    }).join('') : '<p class="ledger-empty">No active negotiations right now.</p>'}

    <h3 style="margin:26px 0 14px;">Inventory</h3>
    <div class="card-grid">
      ${myCars.map(carCardStaticHtml).join('')}
    </div>
  `;

  document.getElementById('dealerSelect').addEventListener('change', e => {
    state.dealerViewId = e.target.value;
    render();
  });
}

function carCardStaticHtml(car) {
  const statusLabel = car.status === 'sold' ? 'Sold' : car.status === 'negotiating' ? 'Negotiating' : 'Available';
  return `
    <div class="car-card">
      <span class="type-tag">${car.type}</span>
      <h3>${car.year} ${car.make} ${car.model}</h3>
      <div class="price-row">${naira(car.askingPrice)}</div>
      <span class="status-chip ${car.status}">${statusLabel}</span>
    </div>
  `;
}

// ----- investor view -----

function renderInvestorView() {
  app.innerHTML = `
    <div class="section-head">
      <div>
        <h2>Fund a dealer</h2>
        <p>Put money behind inventory you believe in, and take a share when it sells.</p>
      </div>
    </div>
    <div class="investor-grid">
      ${DEALERS.map(d => {
        const raised = carRaisedForDealer(d.id);
        const pct = Math.min(100, (raised / d.fundingGoal) * 100);
        return `
          <div class="invest-card">
            <div>
              <h3>${d.name}</h3>
              <p class="dealer-line">${d.city}</p>
            </div>
            <p style="font-size:13.5px;color:var(--ink-soft);">${d.bio}</p>
            <div class="raise-track"><div class="raise-fill" style="width:${pct}%"></div></div>
            <div class="raise-meta"><span>${naira(raised)} raised</span><span>Goal ${naira(d.fundingGoal)}</span></div>
            <p style="font-size:12.5px;color:var(--green);font-weight:600;">Target return: ${Math.round(d.returnRate * 100)}% of profit share</p>
            <div class="invest-form">
              <input type="number" id="investInput-${d.id}" placeholder="Amount (₦)" min="0">
              <button class="btn btn-gold" id="investBtn-${d.id}">Invest</button>
            </div>
            <p class="ledger-empty" id="investMsg-${d.id}"></p>
          </div>
        `;
      }).join('')}
    </div>

    <div class="portfolio-list">
      <h3 style="margin-bottom:14px;">Your portfolio</h3>
      ${renderPortfolio()}
    </div>
  `;

  DEALERS.forEach(d => {
    document.getElementById(`investBtn-${d.id}`).addEventListener('click', () => {
      const input = document.getElementById(`investInput-${d.id}`);
      const val = parseFloat(input.value);
      const result = invest(d.id, val);
      const msgEl = document.getElementById(`investMsg-${d.id}`);
      if (!result.ok) {
        msgEl.textContent = result.message;
        msgEl.style.color = 'var(--rust)';
      } else {
        input.value = '';
        render();
      }
    });
  });
}

function renderPortfolio() {
  const myInvestments = investments.filter(i => i.investorId === INVESTOR.id);
  if (!myInvestments.length) return '<p class="ledger-empty">You haven\'t invested in any dealers yet.</p>';

  const myPayouts = payouts.filter(p => p.investorId === INVESTOR.id);
  const totalPayouts = myPayouts.reduce((s, p) => s + p.amount, 0);

  return `
    ${myInvestments.map(i => `
      <div class="portfolio-row">
        <span>${dealerName(i.dealerId)}</span>
        <span class="amt">${naira(i.amount)} invested</span>
      </div>
    `).join('')}
    <div class="portfolio-row">
      <span>Total payouts received</span>
      <span class="amt" style="color:var(--green);">${naira(totalPayouts)}</span>
    </div>
  `;
}

// ----- ledger -----

function renderLedger() {
  const items = [
    ...transactions.map(t => ({
      timestamp: t.timestamp,
      text: `${dealerName(t.dealerId)} sold a ${CARS.find(c => c.id === t.carId)?.make || ''} ${CARS.find(c => c.id === t.carId)?.model || ''}`,
      amt: naira(t.finalPrice)
    })),
    ...investments.map(i => ({
      timestamp: i.timestamp,
      text: `${i.investorId === INVESTOR.id ? INVESTOR.name : 'An investor'} funded ${dealerName(i.dealerId)}`,
      amt: naira(i.amount)
    })),
    ...payouts.map(p => ({
      timestamp: p.timestamp,
      text: `Payout to ${p.investorId === INVESTOR.id ? INVESTOR.name : 'an investor'} from ${dealerName(p.dealerId)} (${p.carLabel})`,
      amt: naira(p.amount)
    }))
  ].sort((a, b) => b.timestamp - a.timestamp).slice(0, 12);

  ledgerList.innerHTML = items.length
    ? items.map(it => `<div class="ledger-item"><span>${it.text}</span><span class="amt">${it.amt}</span></div>`).join('')
    : '<p class="ledger-empty">No deals or investments yet — try negotiating a car or funding a dealer.</p>';
}

// ---------- role switch ----------

document.getElementById('roleSwitch').addEventListener('click', e => {
  const btn = e.target.closest('.role-btn');
  if (!btn) return;
  document.querySelectorAll('.role-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  state.role = btn.dataset.role;
  render();
});

document.getElementById('modalBackdrop').addEventListener('click', e => {
  if (e.target === modalBackdrop) closeModal();
});

// ---------- hero demo animation (decorative only) ----------

const demoSteps = [
  { ask: 8500000, offer: 6200000, caption: 'Round 1 · dealer is countering…' },
  { ask: 8500000, offer: 7350000, caption: 'Round 2 · gap narrowing…' },
  { ask: 8500000, offer: 7900000, caption: 'Round 3 · almost there…' },
  { ask: 8500000, offer: 8100000, caption: 'Deal reached at ₦8,100,000.' }
];
let demoStepIndex = 0;

function runHeroDemo() {
  const step = demoSteps[demoStepIndex];
  const pct = Math.min(100, (step.offer / step.ask) * 100);
  document.getElementById('demoAsk').textContent = naira(step.ask);
  document.getElementById('demoOffer').textContent = naira(step.offer);
  document.getElementById('demoGap').textContent = naira(step.ask - step.offer);
  document.getElementById('demoMeterFill').style.width = pct + '%';
  document.getElementById('demoMeterMarker').style.left = pct + '%';
  document.getElementById('demoCaption').textContent = step.caption;
  demoStepIndex = (demoStepIndex + 1) % demoSteps.length;
}

runHeroDemo();
setInterval(runHeroDemo, 3200);

// ---------- initial render ----------

render();
