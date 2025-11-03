// app.js - frontend logic
document.addEventListener('DOMContentLoaded', () => {
	const navTrade = document.getElementById('nav-trade');
	const navPortfolio = document.getElementById('nav-portfolio');
	const tradeSection = document.getElementById('trade-section');
	const portfolioSection = document.getElementById('portfolio-section');

	navTrade.addEventListener('click', () => {
		navTrade.classList.add('active');
		navPortfolio.classList.remove('active');
		tradeSection.classList.remove('hidden');
		portfolioSection.classList.add('hidden');
	});
	navPortfolio.addEventListener('click', () => {
		navPortfolio.classList.add('active');
		navTrade.classList.remove('active');
		portfolioSection.classList.remove('hidden');
		tradeSection.classList.add('hidden');
		loadPortfolio();
	});

	// submit trade
	const form = document.getElementById('trade-form');
	const resultEl = document.getElementById('trade-result');
	form.addEventListener('submit', async (e) => {
		e.preventDefault();
		const formData = new FormData(form);
		const data = {};
		formData.forEach((value, key) => {
			data[key] = value;
		});

		resultEl.textContent = 'Submitting trade...';
		try {
			const response = await fetch('/api/trade', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify(data)
			});
			const result = await response.json();
			if (result.success) {
				resultEl.textContent = 'Trade submitted successfully!';
				form.reset();
				loadPortfolio();
				loadBalance();
			} else {
				resultEl.textContent = 'Error: ' + result.message;
			}
		} catch (error) {
			resultEl.textContent = 'Error submitting trade.';
			console.error('Trade submission error:', error);
		}
	});

	// load portfolio
	async function loadPortfolio() {
		const portfolioEl = document.getElementById('portfolio-list');
		portfolioEl.innerHTML = 'Loading portfolio...';
		try {
			const response = await fetch('/api/portfolio');
			const result = await response.json();
			if (result.success) {
				const trades = result.portfolio || [];
				if (trades.length === 0) {
					portfolioEl.innerHTML = '<p>No trades in portfolio.</p>';
					return;
				}

				// build table
				let html = '<table><thead><tr>' +
					'<th>ID</th><th>Time</th><th>From</th><th>To</th><th>Type</th><th>From Token</th><th>To Token</th><th>Amount</th><th>Reason</th><th>Status</th>' +
					'</tr></thead><tbody>';
				trades.slice().reverse().forEach(trade => {
					html += `<tr>` +
						`<td>${escapeHtml(trade.id)}</td>` +
						`<td>${escapeHtml(trade.timestamp)}</td>` +
						`<td>${escapeHtml(trade.fromChain)} (${escapeHtml(trade.fromSpecific)})</td>` +
						`<td>${escapeHtml(trade.toChain)} (${escapeHtml(trade.toSpecific)})</td>` +
						`<td>${escapeHtml(trade.choose)}</td>` +
						`<td>${escapeHtml(trade.fromToken)}</td>` +
						`<td>${escapeHtml(trade.toToken)}</td>` +
						`<td>${escapeHtml(String(trade.amount))}</td>` +
						`<td>${escapeHtml(trade.reason || '')}</td>` +
						`<td>${escapeHtml(trade.status || '')}</td>` +
						`</tr>`;
				});
				html += '</tbody></table>';
				portfolioEl.innerHTML = html;
			} else {
				portfolioEl.innerHTML = 'Error loading portfolio: ' + (result.message || 'Unknown');
			}
		} catch (error) {
			portfolioEl.innerHTML = 'Error loading portfolio.';
			console.error('Portfolio loading error:', error);
		}
	}


	// load balance summary
	async function loadBalance() {
		const el = document.getElementById('balance-values');
		el.textContent = 'Loading...';
		try {
			const resp = await fetch('/api/portfolio/balance');
			const json = await resp.json();
			if (json.success) {
				const parts = [];
				for (const [token, amt] of Object.entries(json.balances || {})) {
					parts.push(`${token}: ${amt}`);
				}
				el.textContent = parts.length ? parts.join(' | ') : '-';
			} else {
				el.textContent = 'Error';
			}
		} catch (err) {
			el.textContent = 'Error';
			console.error(err);
		}
	}

	// addresses
	const addressForm = document.getElementById('address-form');
	const addressesListEl = document.getElementById('addresses-list');
	const verifyResultEl = document.getElementById('verify-result');

	addressForm.addEventListener('submit', async (e) => {
		e.preventDefault();
		const fd = new FormData(addressForm);
		const body = {};
		fd.forEach((v,k)=>body[k]=v);
		try {
			const resp = await fetch('/api/addresses', { method: 'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body)});
			const j = await resp.json();
			if (j.success) {
				addressForm.reset();
				loadAddresses();
				loadPortfolio();
				loadBalance();
			} else {
				verifyResultEl.textContent = 'Error adding address: ' + (j.message||'');
			}
		} catch (err) {
			verifyResultEl.textContent = 'Error adding address';
		}
	});

	async function loadAddresses() {
		addressesListEl.textContent = 'Loading...';
		try {
			const resp = await fetch('/api/addresses');
			const j = await resp.json();
			if (j.success) {
				const list = j.addresses || [];
				if (list.length===0) {
					addressesListEl.innerHTML = '<p>No addresses added.</p>';
					return;
				}
				let html = '<table><thead><tr><th>Label</th><th>Address/ID</th><th>Chain</th><th>Added</th><th>Verify</th></tr></thead><tbody>';
				list.slice().reverse().forEach(it=>{
					html += `<tr>`+
						`<td>${escapeHtml(it.label)}</td>`+
						`<td>${escapeHtml(it.address)}</td>`+
						`<td>${escapeHtml(it.chain)}</td>`+
						`<td>${escapeHtml(it.added)}</td>`+
						`<td><button class="verify-btn" data-id="${escapeHtml(it.address)}">Verify</button></td>`+
					`</tr>`;
				});
				html += '</tbody></table>';
				addressesListEl.innerHTML = html;
				// attach verify handlers
				addressesListEl.querySelectorAll('.verify-btn').forEach(btn=>{
					btn.addEventListener('click', async ()=>{
						const id = btn.getAttribute('data-id');
						verifyResultEl.textContent = 'Verifying ' + id + ' ...';
						try {
							const r = await fetch('/api/verify', { method: 'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ addressOrId: id }) });
							const jr = await r.json();
							if (jr.success) {
								verifyResultEl.textContent = `Verified=${jr.verified} | volume24h=${jr.checks.volume24h} | marketCap=${jr.checks.marketCap}`;
							} else {
								verifyResultEl.textContent = 'Verification failed: ' + (jr.message||'');
							}
						} catch (err) {
							verifyResultEl.textContent = 'Verification error';
						}
					});
				});
			} else {
				addressesListEl.textContent = 'Error loading addresses';
			}
		} catch (err) {
			addressesListEl.textContent = 'Error loading addresses';
		}
	}

	// refresh button
	const refreshBtn = document.getElementById('refresh-balance');
	refreshBtn.addEventListener('click', ()=>{
		loadBalance();
		loadPortfolio();
	});

	// simple HTML escaper
	function escapeHtml(s) {
		if (!s) return '';
		return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
	}

	// initial load
	loadPortfolio();
});
