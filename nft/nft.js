// =====================================================================
// 산타월드 NFT: 지갑 연결 → 가상화폐 결제 → 그 자리에서 NFT 발행 → 3D 파일·이미지 받기
//  - 굿즈(0~999), 드로잉 전시장(1000~), 모두의 사진(1000000~, 누구나 올려서 팔기)
//  - window.SantaNFT.open(id) / openShop(ids, title) / home(tab) / register(item) / owns(id)
//  - 읽기는 공개 RPC로(지갑 없이도 가격·목록 보기), 쓰기(사기·올리기)는 지갑으로.
// =====================================================================
(() => {
  const CFG = window.SANTA_NFT_CONFIG || {}; const NET = CFG.network || {};
  const LS_C = 'santaworld.nft.contract', LS_A = 'santaworld.nft.account';
  const COMMUNITY = 1000000;
  const ABI = [
    'function buy(uint256 itemId) payable returns (uint256)',
    'function items(uint256) view returns (address creator, uint128 price, uint64 left, uint32 sold, bool hidden)',
    'function ownedCount(address, uint256) view returns (uint256)',
    'function list(string name, string image, uint256 price, uint256 supply) returns (uint256)',
    'function nameOf(uint256) view returns (string)',
    'function imageOf(uint256) view returns (string)',
    'function communityCount() view returns (uint256)',
    'function communityPage(uint256 from, uint256 count) view returns (uint256[] ids, address[] creators, uint256[] prices, uint256[] lefts, uint256[] solds, bool[] hiddens, string[] names)',
    'function feeBps() view returns (uint16)',
    'event Bought(address indexed buyer, uint256 indexed itemId, uint256 indexed tokenId, uint256 price)',
    'event Listed(address indexed creator, uint256 indexed itemId, uint256 price, uint256 supply)',
    'error NotForSale(uint256 itemId)', 'error WrongPayment(uint256 sent, uint256 price)', 'error SoldOut(uint256 itemId)', 'error PayFailed()', 'error BadInput()', 'error NotOwner()'
  ];
  const MAX_IMG = 23500, UNLIMITED = (1n << 64n) - 1n;
  const CAT = new Map(); // id -> { id, kind, title, desc, image, glb, artist }
  const KIND = { goods: '굿즈', drawing: '드로잉 작품', photo: '모두의 사진' };
  const hook = () => window.__nftHook || {};
  const contractAddr = () => { const a = (localStorage.getItem(LS_C) || CFG.contract || '').trim(); return /^0x[0-9a-fA-F]{40}$/.test(a) ? a : ''; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const short = a => a ? a.slice(0, 6) + '…' + a.slice(-4) : '';
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  // ---------- ethers 는 처음 열 때만 불러와요 ----------
  let ethP = null;
  function eth() {
    if (window.ethers) return Promise.resolve(window.ethers);
    return ethP || (ethP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'lib/ethers-6.umd.min.js'; s.onload = () => ok(window.ethers); s.onerror = () => { ethP = null; no(new Error('ethers')); }; document.head.appendChild(s); }));
  }
  let roP = null;
  async function ro() { // 읽기 전용(지갑 없이)
    const E = await eth(); const a = contractAddr(); if (!a) return null;
    if (!roP || roP.addr !== a) { const p = new E.JsonRpcProvider(NET.rpc, NET.chainId, { staticNetwork: true }); roP = { addr: a, c: new E.Contract(a, ABI, p) }; }
    return roP.c;
  }

  // ---------- 지갑 ----------
  const W = { acct: localStorage.getItem(LS_A) || '' };
  const wallet = () => window.ethereum || null;
  async function connect() {
    const w = wallet(); if (!w) throw Object.assign(new Error('no-wallet'), { code: 'NO_WALLET' });
    const acc = await w.request({ method: 'eth_requestAccounts' }); W.acct = acc[0] || ''; localStorage.setItem(LS_A, W.acct);
    await ensureChain(); return W.acct;
  }
  async function ensureChain() {
    const w = wallet(); const want = '0x' + NET.chainId.toString(16);
    const cur = await w.request({ method: 'eth_chainId' }); if ((cur || '').toLowerCase() === want) return;
    try { await w.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: want }] }); }
    catch (e) {
      if (e && (e.code === 4902 || /Unrecognized chain|not been added/i.test(e.message || ''))) {
        await w.request({ method: 'wallet_addEthereumChain', params: [{ chainId: want, chainName: NET.name, nativeCurrency: { name: NET.currency, symbol: NET.currency, decimals: 18 }, rpcUrls: [NET.rpc], blockExplorerUrls: [NET.explorer] }] });
      } else throw e;
    }
  }
  async function rw() { const E = await eth(); await connect(); const p = new E.BrowserProvider(wallet()); const s = await p.getSigner(); return new E.Contract(contractAddr(), ABI, s); }
  if (wallet() && wallet().on) wallet().on('accountsChanged', a => { W.acct = (a && a[0]) || ''; localStorage.setItem(LS_A, W.acct); if (DLG.open) DLG.refresh && DLG.refresh(); });
  async function silentAccount() { const w = wallet(); if (!w) return ''; try { const a = await w.request({ method: 'eth_accounts' }); W.acct = a[0] || ''; localStorage.setItem(LS_A, W.acct); } catch (e) {} return W.acct; }

  function niceErr(e) {
    const m = (e && (e.shortMessage || e.reason || e.message)) || String(e);
    if (e && (e.code === 4001 || e.code === 'ACTION_REJECTED' || /rejected|denied/i.test(m))) return '지갑에서 취소했어요.';
    if (e && e.code === 'NO_WALLET') return '지갑이 없어요. 아래 안내대로 지갑 앱을 먼저 준비해 주세요.';
    if (/insufficient funds/i.test(m)) return `지갑에 ${NET.currency}가 모자라요.` + (NET.testnet ? ' 테스트용 ETH를 무료로 받아 오세요.' : '');
    if (/SoldOut/.test(m)) return '다 팔렸어요.';
    if (/NotForSale/.test(m)) return '지금은 판매하지 않는 상품이에요.';
    if (/WrongPayment/.test(m)) return '가격이 바뀌었어요. 다시 열어 주세요.';
    if (/BadInput/.test(m)) return '제목이나 사진이 너무 길거나, 쓸 수 없는 글자(따옴표 등)가 있어요.';
    return '잘 안 됐어요: ' + m.slice(0, 140);
  }
  const fmt = async wei => { const E = await eth(); let s = E.formatEther(wei); if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, ''); return `${s} ${NET.currency}`; };
  const txLink = h => `${NET.explorer}/tx/${h}`;
  const tokenLink = id => `${NET.explorer}/token/${contractAddr()}?a=${id}`;

  // ---------- 카탈로그 ----------
  function register(it) { if (!it || it.id == null) return; const o = Object.assign({ kind: it.id >= COMMUNITY ? 'photo' : it.id >= 1000 ? 'drawing' : 'goods' }, CAT.get(+it.id) || {}, it, { id: +it.id }); CAT.set(o.id, o); }
  const catReady = fetch('nft/items.json').then(r => r.json()).then(d => d.items.forEach(register)).catch(() => {});
  const galReady = fetch('gallery/artworks.json').then(r => r.ok ? r.json() : null).then(d => d && (d.artworks || []).forEach(a => register(Object.assign({ kind: 'drawing' }, a)))).catch(() => {});
  const ready = () => Promise.all([catReady, galReady]);

  async function owns(id) { const a = W.acct || await silentAccount(); if (!a) return false; try { const c = await ro(); return c ? (await c.ownedCount(a, id)) > 0n : false; } catch (e) { return false; } }

  // ---------- 화면 ----------
  const css = `
#nftDlg{position:fixed;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(12,8,10,.6)}
#nftDlg[hidden]{display:none}
#nftDlg .card{width:min(620px,100%);padding:30px 20px 18px;color:#ffe7b0}
#nftDlg .eyebrow{padding:0 60px 0 84px;margin:0}
#nftDlg a.btn{text-decoration:none;display:inline-flex;align-items:center}
#nftDlg h1{margin:2px 0 6px;font-size:22px}
#nftDlg .tabs{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 10px}
#nftDlg .tabs button{font:inherit;font-size:13px;padding:6px 11px;border-radius:999px;border:2px solid #d9a441;background:rgba(0,0,0,.25);color:#ffe7b0;cursor:pointer}
#nftDlg .tabs button.on{background:linear-gradient(180deg,#fff0b8,#f2c86a 38%,#d39a32);color:#4a2408}
#nftDlg .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:10px}
#nftDlg .it{display:flex;flex-direction:column;gap:4px;padding:6px;border-radius:14px;background:rgba(255,246,230,.95);color:#5a1a10;border:2px solid #e2b457;font:inherit;cursor:pointer;text-align:center}
#nftDlg .it img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px;background:#f3d9b0}
#nftDlg .it b{font-size:13px;line-height:1.25}
#nftDlg .it small{font-size:12px;color:#8a4a20}
#nftDlg .it.own{border-color:#4caf6a;box-shadow:0 0 0 2px #4caf6a inset}
#nftDlg .detail{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:14px;align-items:start}
#nftDlg .detail img.big{width:100%;border-radius:14px;border:2px solid #d9a441;background:#f3d9b0}
@media (max-width:560px){#nftDlg .detail{grid-template-columns:1fr}#nftDlg .detail img.big{max-height:38vh;object-fit:contain}}
#nftDlg .row{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
#nftDlg .row .btn{font-size:14px}
#nftDlg .price{font-size:20px;color:#fff2c0;margin:6px 0}
#nftDlg .note{font-size:12.5px;line-height:1.5;color:#f3dcc0;opacity:.92}
#nftDlg .warn{font-size:12.5px;line-height:1.5;background:rgba(0,0,0,.25);border:1px dashed #d9a441;border-radius:10px;padding:8px 10px;margin:8px 0}
#nftDlg .st{font-size:14px;margin:8px 0;min-height:1.4em}
#nftDlg .st a,#nftDlg .note a,#nftDlg .warn a{color:#ffd27a}
#nftDlg label{display:block;font-size:13px;margin:8px 0 3px}
#nftDlg input[type=text],#nftDlg input[type=number]{width:100%;box-sizing:border-box;padding:8px 10px;border-radius:10px;border:2px solid #d9a441;background:#fff8ea;color:#4a2408;font:inherit}
#nftDlg .snap{width:100%;border-radius:12px;border:2px solid #d9a441;background:#000;min-height:80px}
#nftDlg .acct{font-size:12px;opacity:.85}
#nftDlg .x{position:absolute;top:58px;right:14px;z-index:3;padding:4px 11px}
#nftDlg h1{padding-right:48px}
`;
  const DLG = { open: false, tab: 'goods', view: null };
  function el() {
    let d = document.getElementById('nftDlg'); if (d) return d;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    d = document.createElement('section'); d.id = 'nftDlg'; d.hidden = true;
    d.innerHTML = `<div class="card" role="dialog" aria-labelledby="nftTitle"><button class="btn x" data-a="close" aria-label="닫기">✕</button><p class="eyebrow">산타월드 NFT · ${esc(NET.name || '')}</p><h1 id="nftTitle">NFT 굿즈샵</h1><div class="tabs" role="tablist"></div><div class="body"></div><p class="acct"></p></div>`;
    document.body.appendChild(d);
    d.addEventListener('click', e => { if (e.target === d) close(); const b = e.target.closest('[data-a]'); if (b) act(b.dataset.a, b.dataset); });
    d.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); });
    d.addEventListener('keyup', e => e.stopPropagation());
    return d;
  }
  const $b = () => el().querySelector('.body');
  function show() { const d = el(); d.hidden = false; DLG.open = true; (hook().modal || (() => {}))(true); drawAcct(); }
  function close() { el().hidden = true; DLG.open = false; (hook().modal || (() => {}))(false); }
  function drawAcct() { el().querySelector('.acct').innerHTML = W.acct ? `🦊 연결된 지갑 ${esc(short(W.acct))}` : (wallet() ? '지갑이 아직 연결되지 않았어요' : ''); }
  function tabs(on) {
    DLG.tab = on; const hasDraw = [...CAT.values()].some(x => x.kind === 'drawing');
    const T = [['goods', '🎁 굿즈'], hasDraw && ['drawing', '🖼 드로잉'], ['photo', '📷 모두의 사진'], ['mine', '💼 내 NFT'], ['upload', '📸 사진 올리기']].filter(Boolean);
    el().querySelector('.tabs').innerHTML = T.map(([k, n]) => `<button role="tab" class="${k === on ? 'on' : ''}" data-a="tab" data-k="${k}">${n}</button>`).join('');
  }
  const title = t => { el().querySelector('#nftTitle').textContent = t; };

  function notReady() {
    return `<div class="warn">🛠 아직 NFT 판매 준비 중이에요. 운영자가 <a href="nft/admin/" target="_blank" rel="noopener">관리 페이지</a>에서 판매 계약을 올리면 바로 열려요.</div>`;
  }
  function noWalletHelp() {
    const here = location.host + location.pathname;
    return `<div class="warn">🦊 가상화폐 지갑이 필요해요.<br>${isMobile
      ? `휴대폰: <a href="https://metamask.app.link/dapp/${esc(here)}">MetaMask 앱에서 산타월드 열기</a> · <a href="https://go.cb-w.com/dapp?cb_url=${encodeURIComponent(location.href)}">Coinbase Wallet 앱에서 열기</a>`
      : `PC: <a href="https://metamask.io/download/" target="_blank" rel="noopener">MetaMask 설치하기</a> (크롬 확장 프로그램) → 설치 후 이 화면을 새로고침`}
      ${NET.testnet ? `<br>지금은 <b>테스트넷</b>이라 진짜 돈이 들지 않아요. <a href="${esc(NET.faucet)}" target="_blank" rel="noopener">테스트용 ETH 무료로 받기</a>` : ''}</div>`;
  }

  // ---------- 목록 ----------
  async function grid(list, emptyMsg) {
    if (!list.length) return `<p class="note">${emptyMsg}</p>`;
    let prices = {}, mine = {};
    try { const c = await ro(); if (c) { const acct = W.acct;
      await Promise.all(list.map(async it => { if (it.kind === 'photo') return; try { const r = await c.items(it.id); prices[it.id] = r.price > 0n && !r.hidden ? (r.left === 0n ? '다 팔렸어요' : await fmt(r.price)) : '준비 중'; if (acct) mine[it.id] = (await c.ownedCount(acct, it.id)) > 0n; } catch (e) {} }));
    } } catch (e) {}
    return `<div class="grid">${list.map(it => `<button class="it${mine[it.id] ? ' own' : ''}" data-a="item" data-id="${it.id}"><img loading="lazy" alt="" src="${esc(it.image || '')}"><b>${esc(it.title)}</b><small>${mine[it.id] ? '✅ 내 NFT' : esc(it.priceTxt || prices[it.id] || (contractAddr() ? '' : '준비 중'))}</small></button>`).join('')}</div>`;
  }
  async function home(tab = 'goods', ids) {
    show(); await ready(); tabs(tab); DLG.view = () => home(tab, ids); const b = $b(); b.innerHTML = '<p class="note">불러오는 중…</p>';
    if (tab === 'upload') return uploadView();
    if (tab === 'mine') return mineView();
    if (tab === 'photo') return photoView();
    title(tab === 'drawing' ? '드로잉 전시장 NFT' : 'NFT 굿즈샵');
    const list = [...CAT.values()].filter(x => x.kind === tab && (!ids || ids.includes(x.id)));
    b.innerHTML = (contractAddr() ? '' : notReady()) + `<p class="note">고르면 지갑으로 결제하고 <b>그 자리에서 NFT가 새로 발행</b>돼요. NFT를 가진 사람은 ${tab === 'goods' ? '진열대 굿즈의 <b>3D 파일(.glb)</b>과 이미지' : '작품 이미지'}를 받을 수 있어요.</p>` + await grid(list, '아직 상품이 없어요.');
  }

  // ---------- 상품 하나 ----------
  async function open(id) {
    show(); await ready(); id = +id; let it = CAT.get(id);
    if (!it && id >= COMMUNITY) it = await loadPhoto(id);
    if (!it) { $b().innerHTML = '<p class="note">찾을 수 없는 상품이에요.</p>'; return; }
    tabs(it.kind === 'photo' ? 'photo' : it.kind); title(it.title); DLG.view = () => open(id);
    const b = $b(); b.innerHTML = `<div class="detail"><img class="big" alt="${esc(it.title)}" src="${esc(it.image || '')}"><div><p class="note">${esc(KIND[it.kind] || '')}${it.artist ? ' · ' + esc(it.artist) : ''}${it.creator ? ' · 올린 사람 ' + esc(short(it.creator)) : ''}</p><p class="note">${esc(it.desc || '')}</p><div class="price">…</div><div class="row act"></div><div class="st" aria-live="polite"></div></div></div><div class="more"></div>`;
    await drawItem(it);
  }
  async function drawItem(it) {
    const b = $b(), pr = b.querySelector('.price'), row = b.querySelector('.act'), more = b.querySelector('.more');
    if (!pr) return;
    if (!contractAddr()) { pr.textContent = ''; row.innerHTML = ''; more.innerHTML = notReady(); return; }
    let r = null; try { const c = await ro(); r = await c.items(it.id); } catch (e) { pr.textContent = '가격을 못 불러왔어요 (인터넷 확인)'; return; }
    const mine = await owns(it.id);
    const forSale = r.price > 0n && !r.hidden, left = r.left;
    pr.textContent = forSale ? `${await fmt(r.price)}${NET.testnet ? ' (테스트)' : ''}` : (r.hidden ? '판매가 멈춘 상품이에요' : '아직 가격이 정해지지 않았어요');
    const leftTxt = left === UNLIMITED ? '' : left === 0n ? ' · 다 팔렸어요' : ` · ${left}개 남음`;
    let h = '';
    if (mine) {
      h += `<span class="btn" style="cursor:default">✅ 내 NFT예요</span>`;
      if (it.glb) h += `<a class="btn primary" href="${esc(it.glb)}" download="${esc(fileName(it, 'glb'))}">⬇ 3D 파일(.glb)</a>`;
      if (it.image) h += `<a class="btn" href="${esc(it.image)}" download="${esc(fileName(it, it.image.startsWith('data:') ? 'jpg' : (it.image.split('.').pop() || 'jpg')))}">⬇ 이미지</a>`;
    }
    if (forSale && left !== 0n) h += `<button class="btn ${mine ? '' : 'primary'}" data-a="buy" data-id="${it.id}">🪙 ${mine ? '하나 더 사기' : wallet() ? '지갑으로 사고 NFT 받기' : 'NFT로 사기'}</button>`;
    row.innerHTML = h;
    more.innerHTML = `<p class="note">${r.sold} 명이 가지고 있어요${leftTxt}. ${mine ? '' : 'NFT를 사면 ' + (it.glb ? '3D 파일과 이미지를' : '이미지를') + ' 받을 수 있어요.'}</p>` + (wallet() ? '' : noWalletHelp())
      + `<p class="note">NFT를 가지면 파일을 받아 개인적으로 쓰고, 지갑끼리 주고받을 수 있어요. 저작권은 ${it.kind === 'photo' ? '사진 올린 사람' : '산타월드(작가)'}에게 있어요.</p>`
      + (it.kind === 'photo' ? `<p class="note"><button class="btn" data-a="report" data-id="${it.id}">🚩 남의 작품 같아요 (신고)</button></p>` : '');
  }
  const fileName = (it, ext) => `santa-world-${it.id}-${(it.title || '').replace(/[^\w가-힣]+/g, '_').slice(0, 30)}.${ext}`;

  async function buy(id) {
    const st = $b().querySelector('.st'); const set = h => { if (st) st.innerHTML = h; };
    try {
      if (!wallet()) { set(''); $b().querySelector('.more').innerHTML = noWalletHelp(); return; }
      set('🦊 지갑 연결 중… (지갑 창에서 승인해 주세요)'); const c = await rw(); drawAcct();
      const r = await c.items(id); if (!(r.price > 0n)) throw new Error('NotForSale');
      set(`💳 결제 확인 중… 지갑 창에서 <b>${await fmt(r.price)}</b> 결제를 승인해 주세요`);
      const tx = await c.buy(id, { value: r.price });
      set(`⛏ NFT 발행 중… 잠깐만요 · <a href="${txLink(tx.hash)}" target="_blank" rel="noopener">거래 보기</a>`);
      const rc = await tx.wait(); let tokenId = '';
      for (const lg of rc.logs) { try { const p = c.interface.parseLog(lg); if (p && p.name === 'Bought') tokenId = p.args.tokenId.toString(); } catch (e) {} }
      set(`🎉 NFT #${esc(tokenId)} 발행 완료! 이제 내 것이에요 · <a href="${tokenLink(tokenId)}" target="_blank" rel="noopener">블록체인에서 보기</a>`);
      (hook().toast || (() => {}))(`🎉 NFT #${tokenId} 를 받았어요!`);
      window.dispatchEvent(new CustomEvent('santanft:owned', { detail: { id: +id, tokenId } }));
      const it = CAT.get(+id) || await loadPhoto(+id); if (it) await drawItem(it);
      set(`🎉 NFT #${esc(tokenId)} 발행 완료! 위 버튼으로 파일을 받아 가세요 · <a href="${tokenLink(tokenId)}" target="_blank" rel="noopener">블록체인에서 보기</a>`);
    } catch (e) { console.warn(e); set('⚠ ' + esc(niceErr(e))); if (e && e.code === 'NO_WALLET') $b().querySelector('.more').innerHTML = noWalletHelp(); }
  }

  // ---------- 모두의 사진 ----------
  async function loadPhoto(id) {
    try { const c = await ro(); if (!c) return null; const [r, name, img] = await Promise.all([c.items(id), c.nameOf(id), c.imageOf(id)]); if (!name) return null;
      const o = { id, kind: 'photo', title: name, image: img, creator: r.creator, desc: '산타월드 안에서 찍은 사진이에요. 사진은 블록체인 안에 저장돼 있어요.' }; CAT.set(id, o); return o; } catch (e) { return null; }
  }
  async function photoView() {
    title('모두의 사진 전시장'); const b = $b();
    if (!contractAddr()) { b.innerHTML = notReady(); return; }
    try {
      const c = await ro(); const n = Number(await c.communityCount()); const from = Math.max(0, n - 40);
      const pg = n ? await c.communityPage(from, 40) : [[], [], [], [], [], [], []];
      const list = []; for (let k = pg[0].length - 1; k >= 0; k--) { if (pg[5][k]) continue; list.push({ id: Number(pg[0][k]), kind: 'photo', title: pg[6][k], creator: pg[1][k], priceTxt: pg[3][k] === 0n ? '다 팔렸어요' : pg[2][k] > 0n ? await fmt(pg[2][k]) : '판매 중지', image: '' }); }
      b.innerHTML = `<p class="note">누구나 산타월드에서 찍은 사진을 NFT로 전시하고 팔 수 있어요. 판매 금액은 사진 올린 사람에게 바로 가요(수수료 ${Number(await c.feeBps()) / 100}%).</p>` + await grid(list, '아직 올라온 사진이 없어요. 📸 사진 올리기에서 첫 작품을 올려 보세요!');
      // 사진은 블록체인에서 하나씩 불러와요
      for (const it of list) { const known = CAT.get(it.id); const img = known && known.image ? known.image : await c.imageOf(it.id).catch(() => ''); if (!known) CAT.set(it.id, Object.assign(it, { image: img, desc: '산타월드 안에서 찍은 사진이에요. 사진은 블록체인 안에 저장돼 있어요.' })); const im = b.querySelector(`[data-id="${it.id}"] img`); if (im) im.src = img; }
    } catch (e) { b.innerHTML = `<p class="note">⚠ ${esc(niceErr(e))}</p>`; }
  }

  // ---------- 내 NFT ----------
  async function mineView() {
    title('내 NFT 보관함'); const b = $b();
    if (!contractAddr()) { b.innerHTML = notReady(); return; }
    const a = W.acct || await silentAccount();
    if (!a) { b.innerHTML = `<p class="note">지갑을 연결하면 내가 가진 NFT와 받을 수 있는 파일이 보여요.</p><div class="row"><button class="btn primary" data-a="connect">🦊 지갑 연결</button></div>` + (wallet() ? '' : noWalletHelp()); return; }
    try {
      const c = await ro(); const n = Number(await c.communityCount()); const ids = [...CAT.keys()].filter(i => i < COMMUNITY);
      for (let k = Math.max(0, n - 200); k < n; k++) ids.push(COMMUNITY + k);
      const have = (await Promise.all(ids.map(async i => ((await c.ownedCount(a, i)) > 0n ? i : null)))).filter(i => i != null);
      const list = []; for (const i of have) { const it = CAT.get(i) || await loadPhoto(i); if (it) list.push(Object.assign({}, it, { priceTxt: '✅ 눌러서 파일 받기' })); }
      b.innerHTML = `<p class="note">지갑 ${esc(short(a))} 이(가) 가진 산타월드 NFT ${list.length}개</p>` + await grid(list, '아직 가진 NFT가 없어요.');
    } catch (e) { b.innerHTML = `<p class="note">⚠ ${esc(niceErr(e))}</p>`; }
  }

  // ---------- 사진 올리기 ----------
  const UP = { data: '' };
  function uploadView() {
    title('📸 내 사진을 NFT로 전시하기'); const b = $b();
    if (!contractAddr()) { b.innerHTML = notReady(); return; }
    b.innerHTML = `<p class="note">지금 보이는 산타월드 화면을 찍거나, 맵 안에서 찍어 둔 사진 파일을 골라 올려요. 사진은 작게 줄여서 <b>블록체인 안에 직접</b> 저장돼요(따로 서버가 필요 없어요).</p>
      <div class="row"><button class="btn primary" data-a="snap">📸 지금 화면 찍기</button><label class="btn" style="margin:0;cursor:pointer">🖼 사진 파일 고르기<input type="file" accept="image/*" hidden id="nftFile"></label></div>
      <img class="snap" alt="올릴 사진 미리보기" ${UP.data ? `src="${UP.data}"` : 'hidden'}>
      <label for="nftName">제목</label><input type="text" id="nftName" maxlength="40" placeholder="예: 눈 내리는 HUB 광장">
      <label for="nftPrice">가격 (${esc(NET.currency)})</label><input type="number" id="nftPrice" min="0.000001" step="0.0001" value="0.001">
      <label for="nftSupply">몇 개 팔까요? (0 = 제한 없음)</label><input type="number" id="nftSupply" min="0" step="1" value="10">
      <label style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" id="nftMine"> <span>내가 산타월드 안에서 직접 찍은 사진이에요. 다른 사람 작품·얼굴을 허락 없이 쓰지 않았어요.</span></label>
      <div class="row"><button class="btn primary" data-a="list">🪙 NFT로 전시하고 판매 시작</button></div><div class="st" aria-live="polite"></div>
      <p class="note">올릴 때 블록체인 수수료(가스비)가 조금 들어요${NET.testnet ? ' (테스트넷은 무료 테스트 ETH로)' : ''}. 팔리면 금액이 바로 내 지갑으로 와요.</p>`
      + (wallet() ? '' : noWalletHelp());
    b.querySelector('#nftFile').addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; const im = new Image(); im.onload = () => { setSnap(im); URL.revokeObjectURL(im.src); }; im.src = URL.createObjectURL(f); });
  }
  function setSnap(src) { UP.data = shrink(src); const im = $b().querySelector('img.snap'); if (im) { im.src = UP.data; im.hidden = false; } }
  function shrink(src) { // 블록체인에 넣을 수 있게 작게
    const sw = src.naturalWidth || src.width, sh = src.naturalHeight || src.height;
    for (const maxW of [560, 480, 400, 340, 280, 220]) {
      const s = Math.min(1, maxW / sw), w = Math.round(sw * s), h = Math.round(sh * s);
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(src, 0, 0, w, h);
      for (const q of [.72, .62, .52, .42]) { const u = cv.toDataURL('image/jpeg', q); if (u.length <= MAX_IMG) return u; }
    }
    return '';
  }
  async function doList() {
    const b = $b(), st = b.querySelector('.st'); const set = h => { st.innerHTML = h; };
    const name = b.querySelector('#nftName').value.replace(/["\\\u0000-\u001f]/g, '').trim();
    const price = b.querySelector('#nftPrice').value.trim(), sup = Math.max(0, Math.floor(+b.querySelector('#nftSupply').value || 0));
    if (!UP.data) return set('먼저 사진을 찍거나 골라 주세요.');
    if (!name) return set('제목을 적어 주세요.');
    if (new TextEncoder().encode(name).length > 80) return set('제목이 너무 길어요.');
    if (!b.querySelector('#nftMine').checked) return set('직접 찍은 사진인지 확인란에 체크해 주세요.');
    try {
      const E = await eth(); const wei = E.parseEther(price || '0'); if (wei <= 0n) return set('가격을 0보다 크게 적어 주세요.');
      if (!wallet()) { set(''); b.insertAdjacentHTML('beforeend', noWalletHelp()); return; }
      set('🦊 지갑 연결 중…'); const c = await rw(); drawAcct();
      set('✍ 지갑 창에서 전시(등록)를 승인해 주세요 · 사진을 블록체인에 저장하는 수수료가 조금 들어요');
      const tx = await c.list(name, UP.data, wei, sup);
      set(`⛏ 블록체인에 사진 저장 중… <a href="${txLink(tx.hash)}" target="_blank" rel="noopener">거래 보기</a>`);
      const rc = await tx.wait(); let itemId = '';
      for (const lg of rc.logs) { try { const p = c.interface.parseLog(lg); if (p && p.name === 'Listed') itemId = p.args.itemId.toString(); } catch (e) {} }
      UP.data = '';
      set(`🎉 전시 완료! 작품 번호 ${esc(itemId)} · 이제 누구나 '📷 모두의 사진'에서 사 갈 수 있어요. <button class="btn" data-a="item" data-id="${esc(itemId)}">내 작품 보기</button>`);
      window.dispatchEvent(new CustomEvent('santanft:listed', { detail: { id: +itemId } }));
    } catch (e) { console.warn(e); set('⚠ ' + esc(niceErr(e))); }
  }

  // ---------- 버튼 처리 ----------
  async function act(a, ds) {
    if (a === 'close') return close();
    if (a === 'tab') return home(ds.k);
    if (a === 'item') return open(+ds.id);
    if (a === 'buy') return buy(+ds.id);
    if (a === 'list') return doList();
    if (a === 'connect') { try { await connect(); drawAcct(); mineView(); } catch (e) { $b().insertAdjacentHTML('beforeend', `<p class="note">⚠ ${esc(niceErr(e))}</p>`); } return; }
    if (a === 'snap') { const h = hook(); if (!h.snap) return; el().hidden = true; await new Promise(r => setTimeout(r, 60)); try { const cv = h.snap(); setSnap(cv); } finally { el().hidden = false; } return; }
    if (a === 'report') { (hook().toast || alert)(`작품 번호 ${ds.id} 신고를 받았어요. 운영자가 확인 후 숨길게요.`); try { const k = 'santaworld.nft.reports'; const r = JSON.parse(localStorage.getItem(k) || '[]'); r.push({ id: +ds.id, t: Date.now() }); localStorage.setItem(k, JSON.stringify(r)); } catch (e) {} (hook().report || (() => {}))(+ds.id); }
  }
  DLG.refresh = () => DLG.view && DLG.view();

  window.SantaNFT = { open, openShop: (ids, t) => home('goods', ids).then(() => t && title(t)), home, register, owns, close, get contract() { return contractAddr(); }, get config() { return CFG; }, get account() { return W.acct; } };
  silentAccount();
})();
