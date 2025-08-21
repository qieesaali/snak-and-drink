/** Snak & Drink — interactive store demo
 * Features: slider, animations, cart with localStorage, promo, checkout flow, bg music control.
 */

const $ = (sel, ctx=document) => ctx.querySelector(sel);
const $$ = (sel, ctx=document) => Array.from(ctx.querySelectorAll(sel));

const products = [
  {id:'boba',   name:'Brown Sugar Boba', price:23000, img:'assets/images/boba.svg', category:'drink'},
  {id:'matcha', name:'Iced Matcha Latte', price:25000, img:'assets/images/matcha.svg', category:'drink'},
  {id:'coffee', name:'Caramel Coffee', price:24000, img:'assets/images/coffee.svg', category:'drink'},
  {id:'tea',    name:'Lychee Tea', price:20000, img:'assets/images/tea.svg', category:'drink'},
  {id:'fries',  name:'Crispy Fries', price:18000, img:'assets/images/fries.svg', category:'snack'},
  {id:'nachos', name:'Cheesy Nachos', price:22000, img:'assets/images/nachos.svg', category:'snack'},
  {id:'cookies',name:'Choco Cookies', price:16000, img:'assets/images/cookies.svg', category:'snack'},
  {id:'donut',  name:'Pink Donut', price:15000, img:'assets/images/donut.svg', category:'snack'},
];

const cartKey = 'snakCart';
const cart = {
  items: JSON.parse(localStorage.getItem(cartKey) || '[]'),
  save(){ localStorage.setItem(cartKey, JSON.stringify(this.items)); renderCart(); renderOrderSummary(); },
  add(id, qty=1){
    const i = this.items.find(it=>it.id===id);
    if(i){ i.qty += qty } else { this.items.push({id, qty}) }
    this.save();
  },
  remove(id){ this.items = this.items.filter(it=>it.id!==id); this.save(); },
  setQty(id, qty){ const i=this.items.find(it=>it.id===id); if(i){ i.qty = Math.max(1, qty); this.save(); } },
  clear(){ this.items = []; this.save(); }
};

function money(n){ return new Intl.NumberFormat('id-ID',{style:'currency', currency:'IDR', maximumFractionDigits:0}).format(n) }

// Build product cards
function buildProducts(){
  const grid = $('#productGrid');
  grid.innerHTML = '';
  products.forEach(p=>{
    const el = document.createElement('div');
    el.className = 'product reveal';
    el.innerHTML = `
      <img src="${p.img}" alt="${p.name}">
      <div class="p-body">
        <div class="p-name">${p.name}</div>
        <div class="p-price">${money(p.price)}</div>
        <div class="qty">
          <button aria-label="Kurangi" class="dec">−</button>
          <input type="number" min="1" value="1" style="width:44px; text-align:center; border:0; background:#F7F3FF; border-radius:8px; padding:6px" />
          <button aria-label="Tambah" class="inc">+</button>
          <button class="cta add" style="margin-left:auto">Tambah</button>
        </div>
      </div>
    `;
    const input = $('input', el);
    $('.inc', el).addEventListener('click', ()=> input.value = (+input.value||1)+1 );
    $('.dec', el).addEventListener('click', ()=> input.value = Math.max(1,(+input.value||1)-1) );
    $('.add', el).addEventListener('click', ()=> cart.add(p.id, +input.value||1) );
    grid.appendChild(el);
  })
}
buildProducts();

// Slider
(function(){
  const slider = $('#slider');
  const slides = $('.slides', slider);
  const imgs = $$('img', slides);
  const prev = $('.prev', slider), next = $('.next', slider), dots = $('#dots');
  let i = 0, timer;

  imgs.forEach((_,idx)=>{
    const b = document.createElement('button');
    if(idx===0) b.classList.add('active');
    b.addEventListener('click', ()=> go(idx));
    dots.appendChild(b);
  });

  function go(index){
    i = (index+imgs.length)%imgs.length;
    slides.style.transform = `translateX(-${i*100}%)`;
    $$('.dots button', slider).forEach((d,idx)=> d.classList.toggle('active', idx===i) );
    restart();
  }

  function restart(){ clearInterval(timer); timer = setInterval(()=> go(i+1), 4000) }
  prev.addEventListener('click', ()=> go(i-1));
  next.addEventListener('click', ()=> go(i+1));
  restart();
})();

// Reveal animation
const io = new IntersectionObserver(entries=>{
  entries.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('show'); io.unobserve(e.target); } });
},{threshold:.15});
$$('.reveal').forEach(el=> io.observe(el) );

// Cart drawer
const drawer = $('#cartDrawer');
$('#cartButton').addEventListener('click', ()=> drawer.classList.add('open'));
$('#closeCart').addEventListener('click', ()=> drawer.classList.remove('open'));
$('#checkoutBtn').addEventListener('click', ()=>{
  drawer.classList.remove('open');
  document.location.hash = '#checkout';
});

// Render cart contents and totals
function renderCart(){
  $('#cartCount').textContent = cart.items.reduce((a,b)=>a+b.qty,0);
  const body = $('#cartItems');
  body.innerHTML = '';
  cart.items.forEach(ci=>{
    const p = products.find(x=>x.id===ci.id);
    const row = document.createElement('div');
    row.className = 'cart-item';
    row.innerHTML = `
      <img src="${p.img}" alt="${p.name}">
      <div>
        <div class="title">${p.name}</div>
        <div class="small">${money(p.price)} × ${ci.qty}</div>
        <div class="qty" style="margin-top:6px">
          <button class="dec">−</button>
          <input type="number" min="1" value="${ci.qty}" style="width:44px; text-align:center; border:0; background:#F7F3FF; border-radius:8px; padding:6px" />
          <button class="inc">+</button>
        </div>
      </div>
      <button class="remove" title="Hapus" aria-label="Hapus" style="background:transparent;border:0;font-size:20px">×</button>
    `;
    $('.remove', row).addEventListener('click', ()=> cart.remove(ci.id));
    const input = $('input', row);
    $('.inc', row).addEventListener('click', ()=> cart.setQty(ci.id, (+input.value||1)+1) );
    $('.dec', row).addEventListener('click', ()=> cart.setQty(ci.id, Math.max(1,(+input.value||1)-1)) );
    input.addEventListener('input', ()=> cart.setQty(ci.id, +input.value||1));
    body.appendChild(row);
  });

  // totals & promo: 10% off when >=2 drinks
  const subtotal = cart.items.reduce((sum,ci)=> sum + (products.find(p=>p.id===ci.id).price * ci.qty), 0);
  const drinkCount = cart.items.reduce((n,ci)=> n + (products.find(p=>p.id===ci.id).category==='drink' ? ci.qty : 0), 0);
  const drinkSubtotal = cart.items.reduce((sum,ci)=> sum + (products.find(p=>p.id===ci.id).category==='drink' ? products.find(p=>p.id===ci.id).price * ci.qty : 0), 0);
  const promo = drinkCount >= 2 ? Math.round(drinkSubtotal * 0.10) : 0;
  const total = subtotal - promo;

  $('#cartTotals').innerHTML = `
    <div class="price-row"><span>Subtotal</span><strong>${money(subtotal)}</strong></div>
    <div class="price-row"><span>Promo Minuman</span><strong>− ${money(promo)}</strong></div>
    <div class="price-row"><span>Total</span><strong>${money(total)}</strong></div>
  `;
}
renderCart();

// Order summary (checkout)
function renderOrderSummary(){
  const wrap = $('#orderSummary');
  wrap.innerHTML = '';
  if(cart.items.length===0){
    wrap.innerHTML = '<p>Keranjang kosong. Yuk pilih menu favorit kamu dulu!</p>';
    return;
  }
  cart.items.forEach(ci=>{
    const p = products.find(x=>x.id===ci.id);
    const line = document.createElement('div');
    line.className = 'line';
    line.innerHTML = `<span>${p.name} × ${ci.qty}</span><strong>${money(p.price*ci.qty)}</strong>`;
    wrap.appendChild(line);
  });

  const subtotal = cart.items.reduce((sum,ci)=> sum + (products.find(p=>p.id===ci.id).price * ci.qty), 0);
  const drinkCount = cart.items.reduce((n,ci)=> n + (products.find(p=>p.id===ci.id).category==='drink' ? ci.qty : 0), 0);
  const drinkSubtotal = cart.items.reduce((sum,ci)=> sum + (products.find(p=>p.id===ci.id).category==='drink' ? products.find(p=>p.id===ci.id).price * ci.qty : 0), 0);
  const promo = drinkCount >= 2 ? Math.round(drinkSubtotal * 0.10) : 0;
  const total = subtotal - promo;

  wrap.insertAdjacentHTML('beforeend', `
    <hr />
    <div class="line"><span>Subtotal</span><strong>${money(subtotal)}</strong></div>
    <div class="line"><span>Promo Minuman</span><strong>− ${money(promo)}</strong></div>
    <div class="line"><span>Total</span><strong>${money(total)}</strong></div>
  `);
}
renderOrderSummary();

// Checkout form
$('#checkoutForm').addEventListener('submit', (e)=>{
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.currentTarget).entries());
  if(cart.items.length===0){
    alert('Keranjang masih kosong 😅');
    return;
  }
  const receipt = {
    buyer: data,
    items: cart.items.map(ci=>{
      const p = products.find(x=>x.id===ci.id);
      return {name:p.name, qty:ci.qty, price:p.price, total:p.price*ci.qty}
    }),
    createdAt: new Date().toISOString()
  };
  // Simulate success
  alert('Order diterima! Cek file bukti order (receipt.json). Terima kasih 💜');
  // Offer download
  const blob = new Blob([JSON.stringify(receipt, null, 2)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'receipt.json'; a.click();
  URL.revokeObjectURL(url);
  cart.clear();
  e.currentTarget.reset();
  renderCart(); renderOrderSummary();
});

// Footer year
$('#year').textContent = new Date().getFullYear();

// Audio controls
const bgm = $('#bgm');
const audioToggle = $('#audioToggle');
$('#playMusic').addEventListener('click', ()=> { bgm.play(); });
audioToggle.addEventListener('click', ()=>{
  if(bgm.paused){ bgm.play(); audioToggle.style.opacity = '1'; }
  else { bgm.pause(); audioToggle.style.opacity = '.6'; }
});
