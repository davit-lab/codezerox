// Advanced MERCAT stages: quick view, full cart, checkout. Sandbox JS avoids template literals on purpose.
export const PRO_HTML = {
  quick: `<div class="qv" role="dialog" aria-modal="true" aria-label="პროდუქტის დეტალები" hidden>
  <div class="qv-card">
    <button class="qv-x" aria-label="დახურვა">×</button>
    <div class="qv-gallery"><img class="qv-main" alt=""><div class="qv-thumbs"></div></div>
    <div class="qv-info">
      <span class="cat qv-cat"></span>
      <h2 class="qv-name"></h2>
      <p class="qv-rate">★★★★★ <small>4.9 · 128 შეფასება</small></p>
      <strong class="qv-price"></strong>
      <p class="qv-label">ფერი</p><div class="qv-colors" role="radiogroup" aria-label="ფერი"></div>
      <p class="qv-label">ზომა</p><div class="qv-sizes" role="radiogroup" aria-label="ზომა"></div>
      <p class="qv-stock"></p>
      <button class="qv-add">კალათაში დამატება</button>
    </div>
  </div>
</div>`,
  toast: `<div class="toast" role="status" aria-live="polite"></div>`,
  ship: `  <div class="ship"><p class="ship-text"></p><div class="ship-bar"><i></i></div></div>`,
  checkout: `<div class="co" role="dialog" aria-modal="true" aria-label="შეკვეთის გაფორმება" hidden>
  <form class="co-card" novalidate>
    <button type="button" class="qv-x co-x" aria-label="დახურვა">×</button>
    <div class="co-step">
      <h2>შეკვეთის გაფორმება</h2>
      <label>სახელი და გვარი<input name="name" required minlength="3"></label>
      <label>ტელეფონი<input name="phone" type="tel" required pattern="5[0-9]{8}" placeholder="5XXXXXXXX"></label>
      <label>მისამართი<input name="addr" required minlength="6" placeholder="ქალაქი, ქუჩა, ნომერი"></label>
      <div class="promo"><input name="promo" placeholder="პრომო-კოდი (CODE10)" aria-label="პრომო-კოდი"><button type="button" class="promo-btn">შემოწმება</button></div>
      <p class="promo-msg" aria-live="polite"></p>
      <div class="line"><span>პროდუქტები</span><span id="co-sub"></span></div>
      <div class="line"><span>ფასდაკლება</span><span id="co-disc">0 ₾</span></div>
      <div class="line"><span>მიწოდება</span><span id="co-ship"></span></div>
      <div class="line big"><span>სულ</span><strong id="co-total"></strong></div>
      <button class="pay">გადახდა</button>
    </div>
    <div class="co-done" hidden>
      <div class="tick">✓</div>
      <h2>შეკვეთა მიღებულია!</h2>
      <p>შეკვეთის ნომერი <b id="ord">#ORD-849</b></p>
      <p class="muted">კურიერი დაგიკავშირდება 24 საათში.</p>
      <button type="button" class="again">შოპინგის გაგრძელება</button>
    </div>
  </form>
</div>`,
};

export const PRO_CSS = {
  quick: `
.product img{transition:transform .5s ease;cursor:zoom-in}.product{overflow:hidden}.product:hover img{transform:scale(1.05)}
.qv{position:fixed;inset:0;background:rgba(22,21,19,.55);display:grid;place-items:center;padding:16px;z-index:20;animation:fade .25s}
.qv[hidden],.co[hidden]{display:none}
.qv-card{position:relative;background:#f6f3ee;max-width:820px;width:100%;display:grid;grid-template-columns:1fr 1fr;gap:28px;padding:28px;max-height:92vh;overflow:auto;animation:rise .3s}
.qv-x{position:absolute;top:10px;right:14px;border:0;background:none;font-size:26px}
.qv-main{width:100%;aspect-ratio:1;object-fit:cover;background:#e9e4dc}
.qv-thumbs{display:flex;gap:8px;margin-top:8px}.qv-thumbs img{width:56px;height:56px;object-fit:cover;opacity:.5;cursor:pointer;border:1px solid transparent}.qv-thumbs img.on{opacity:1;border-color:#161513}
.qv-name{font-size:28px;margin:6px 0}.qv-rate{color:#c2410c;font-size:14px;margin-bottom:10px}.qv-rate small{color:#6b645b}
.qv-price{font-size:22px;display:block;margin-bottom:16px}.qv-label{font-size:12px;text-transform:uppercase;letter-spacing:.1em;color:#6b645b;margin:12px 0 6px}
.qv-colors,.qv-sizes{display:flex;gap:8px;flex-wrap:wrap}
.sw{width:30px;height:30px;border-radius:50%;border:2px solid #f6f3ee;outline:1px solid #bbb}.sw[aria-checked=true]{outline:2px solid #161513}
.sz{min-width:44px;padding:8px;border:1px solid #bbb;background:none}.sz[aria-checked=true]{background:#161513;color:#fff;border-color:#161513}.sz:disabled{opacity:.3;text-decoration:line-through;cursor:not-allowed}
.qv-stock{font-size:13px;margin:14px 0}.qv-stock.low{color:#c2410c}
.qv-add{width:100%;background:#161513;color:#f6f3ee;border:0;padding:14px}.qv-add:disabled{opacity:.4}
@keyframes fade{from{opacity:0}}@keyframes rise{from{transform:translateY(20px);opacity:0}}
@media(max-width:700px){.qv-card{grid-template-columns:1fr;padding:20px}}`,
  cart: `
.items li{display:grid;grid-template-columns:52px 1fr auto;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid #eee}
.items img{width:52px;height:52px;object-fit:cover}.items small{color:#6b645b;display:block}
.qty{display:inline-flex;border:1px solid #bbb;margin-top:4px}.qty button{border:0;background:none;width:26px}.qty span{width:22px;text-align:center}
.rm{border:0;background:none;color:#6b645b;font-size:12px;text-decoration:underline}
.empty{color:#6b645b;font-size:14px;padding:30px 0;text-align:center}
.ship{background:#f6f3ee;padding:12px}.ship-text{font-size:13px;margin-bottom:8px}.ship-bar{height:4px;background:#e2dcd2}.ship-bar i{display:block;height:100%;background:#c2410c;width:0;transition:width .4s}
.badge.pop{animation:pop .35s}@keyframes pop{50%{transform:scale(1.5)}}
.toast{position:fixed;left:50%;bottom:24px;transform:translate(-50%,140%);background:#161513;color:#f6f3ee;padding:12px 20px;font-size:14px;transition:transform .3s;z-index:30}
.toast.show{transform:translate(-50%,0)}`,
  checkout: `
.co{position:fixed;inset:0;background:rgba(22,21,19,.55);display:grid;place-items:center;padding:16px;z-index:25;animation:fade .25s}
.co-card{position:relative;background:#fff;width:min(440px,100%);padding:28px;max-height:92vh;overflow:auto;animation:rise .3s}
.co-card h2{margin-bottom:16px}.co-card label{display:block;font-size:13px;margin-bottom:12px}
.co-card input{width:100%;padding:11px;border:1px solid #bbb;margin-top:4px;background:#fff}.co-card input.bad{border-color:#c2410c}
.promo{display:flex;gap:6px}.promo input{margin:0}.promo-btn{border:1px solid #161513;background:none;padding:0 14px}
.promo-msg{font-size:12px;min-height:18px;margin:6px 0 10px}.promo-msg.ok{color:#15803d}.promo-msg.err{color:#c2410c}
.line{display:flex;justify-content:space-between;font-size:14px;padding:4px 0}.line.big{font-size:18px;border-top:1px solid #161513;margin-top:8px;padding-top:12px}
.pay,.again{width:100%;margin-top:16px;background:#c2410c;color:#fff;border:0;padding:14px;font-weight:600}
.co-done{text-align:center;padding:20px 0}.tick{width:64px;height:64px;border-radius:50%;background:#15803d;color:#fff;font-size:32px;display:grid;place-items:center;margin:0 auto 16px;animation:pop .5s}
.muted{color:#6b645b;font-size:14px;margin-top:6px}`,
};

const DATA = `const catalog=[
  {name:'Field Watch 38',cat:'აქსესუარი',price:289,stock:4,colors:['#1f2937','#b45309','#e5e7eb'],sizes:['38mm','42mm'],out:[],imgs:['photo-1523275335684-37898b6baf30','photo-1524592094714-0f0654e20314']},
  {name:'Studio Headphones',cat:'ხმა',price:349,stock:12,colors:['#161513','#f5f5f4'],sizes:['სტანდარტი'],out:[],imgs:['photo-1505740420928-5e560c06d30e','photo-1484704849700-f032a568e944']},
  {name:'Runner Red',cat:'ფეხსაცმელი',price:219,stock:2,colors:['#dc2626','#161513'],sizes:['40','41','42','43','44'],out:['44'],imgs:['photo-1542291026-7eec264c27ff','photo-1606107557195-0e29a4b5b4aa']},
  {name:'Shade 02',cat:'აქსესუარი',price:129,stock:0,colors:['#161513','#78350f'],sizes:['სტანდარტი'],out:[],imgs:['photo-1572635196237-14b3f281503f']}
];
const pic=function(id,w){return 'https://images.unsplash.com/'+id+'?w='+(w||600)+'&q=70&auto=format&fit=crop';};
const toastEl=document.querySelector('.toast');
function toast(msg){toastEl.textContent=msg;toastEl.classList.add('show');clearTimeout(toastEl.t);toastEl.t=setTimeout(function(){toastEl.classList.remove('show');},2200);}
let cart=[];
`;

const QUICK = `
const qv=document.querySelector('.qv');
let pick={};
function openQuick(i){
  const p=catalog[i];pick={i:i,color:p.colors[0],size:p.sizes.find(function(s){return p.out.indexOf(s)<0;})};
  qv.querySelector('.qv-cat').textContent=p.cat;
  qv.querySelector('.qv-name').textContent=p.name;
  qv.querySelector('.qv-price').textContent=p.price+' ₾';
  const main=qv.querySelector('.qv-main');main.src=pic(p.imgs[0],900);main.alt=p.name;
  qv.querySelector('.qv-thumbs').innerHTML=p.imgs.map(function(id,k){return '<img src="'+pic(id,120)+'" data-id="'+id+'" class="'+(k?'':'on')+'" alt="ხედი '+(k+1)+'">';}).join('');
  qv.querySelector('.qv-colors').innerHTML=p.colors.map(function(c){return '<button class="sw" role="radio" aria-label="ფერი '+c+'" aria-checked="'+(c===pick.color)+'" data-c="'+c+'" style="background:'+c+'"></button>';}).join('');
  qv.querySelector('.qv-sizes').innerHTML=p.sizes.map(function(s){var off=p.out.indexOf(s)>=0;return '<button class="sz" role="radio" aria-checked="'+(s===pick.size)+'" data-s="'+s+'"'+(off?' disabled':'')+'>'+s+'</button>';}).join('');
  const st=qv.querySelector('.qv-stock');
  st.textContent=p.stock===0?'მარაგში არ არის':p.stock<5?'დარჩა მხოლოდ '+p.stock+' ცალი':'მარაგშია · მიწოდება 1–2 დღეში';
  st.classList.toggle('low',p.stock<5);
  qv.querySelector('.qv-add').disabled=p.stock===0;
  qv.hidden=false;qv.querySelector('.qv-x').focus();
}
function closeQuick(){qv.hidden=true;}
document.querySelectorAll('.product img').forEach(function(img,i){img.addEventListener('click',function(){openQuick(i);});});
qv.addEventListener('click',function(e){
  const t=e.target;
  if(t===qv||t.classList.contains('qv-x'))return closeQuick();
  if(t.dataset.id){qv.querySelector('.qv-main').src=pic(t.dataset.id,900);qv.querySelectorAll('.qv-thumbs img').forEach(function(x){x.classList.toggle('on',x===t);});}
  if(t.dataset.c){pick.color=t.dataset.c;qv.querySelectorAll('.sw').forEach(function(x){x.setAttribute('aria-checked',x===t);});}
  if(t.dataset.s){pick.size=t.dataset.s;qv.querySelectorAll('.sz').forEach(function(x){x.setAttribute('aria-checked',x===t);});}
  if(t.classList.contains('qv-add')){addToCart(pick.i,pick.size,pick.color);closeQuick();}
});
document.addEventListener('keydown',function(e){if(e.key==='Escape'){closeQuick();if(window.closeCheckout)closeCheckout();}});
`;

const CART_SIMPLE = `
function addToCart(i){cart.push({i:i,q:1});toast(catalog[i].name+' დაემატა კალათაში ✓');}
`;

const CART = `
const FREE=150;
const drawer=document.querySelector('.drawer');
const badge=document.querySelector('.badge');
function subtotal(){return cart.reduce(function(s,l){return s+catalog[l.i].price*l.q;},0);}
function addToCart(i,size,color){
  const p=catalog[i];if(p.stock===0)return toast('ეს ნივთი ამოიწურა');
  size=size||p.sizes.find(function(s){return p.out.indexOf(s)<0;});color=color||p.colors[0];
  const found=cart.find(function(l){return l.i===i&&l.size===size&&l.color===color;});
  if(found){if(found.q>=p.stock)return toast('მარაგში მეტი არ არის');found.q++;}else cart.push({i:i,size:size,color:color,q:1});
  render();badge.classList.remove('pop');void badge.offsetWidth;badge.classList.add('pop');
  toast(p.name+' დაემატა კალათაში ✓');
}
function render(){
  const list=document.querySelector('.items');
  list.innerHTML=cart.length?cart.map(function(l,k){const p=catalog[l.i];return '<li><img src="'+pic(p.imgs[0],120)+'" alt=""><div>'+p.name+'<small>'+l.size+' · '+p.price+' ₾</small><div class="qty"><button data-k="'+k+'" data-d="-1" aria-label="შემცირება">−</button><span>'+l.q+'</span><button data-k="'+k+'" data-d="1" aria-label="გაზრდა">+</button></div></div><div><b>'+(p.price*l.q)+' ₾</b><br><button class="rm" data-rm="'+k+'">წაშლა</button></div></li>';}).join(''):'<li class="empty">კალათა ცარიელია</li>';
  badge.textContent=cart.reduce(function(s,l){return s+l.q;},0);
  const sum=subtotal();document.getElementById('sum').textContent=sum+' ₾';
  const left=FREE-sum;
  document.querySelector('.ship-text').textContent=sum===0?'უფასო მიწოდება '+FREE+' ₾-დან':left>0?'დაამატე '+left+' ₾ და მიწოდება უფასოა':'🎉 მიწოდება უფასოა!';
  document.querySelector('.ship-bar i').style.width=Math.min(100,sum/FREE*100)+'%';
  document.querySelector('.checkout').disabled=!cart.length;
}
document.querySelector('.items').addEventListener('click',function(e){
  const t=e.target;
  if(t.dataset.d){const l=cart[t.dataset.k];const nq=l.q+Number(t.dataset.d);if(nq>catalog[l.i].stock)return toast('მარაგში მეტი არ არის');l.q=nq;if(l.q<1)cart.splice(t.dataset.k,1);}
  if(t.dataset.rm){const gone=cart.splice(t.dataset.rm,1)[0];toast(catalog[gone.i].name+' წაიშალა');}
  render();
});
document.querySelectorAll('.add').forEach(function(b){b.addEventListener('click',function(){addToCart(Number(b.dataset.id));drawer.classList.add('open');});});
document.querySelector('.cart-btn').addEventListener('click',function(){drawer.classList.add('open');});
document.querySelector('.close').addEventListener('click',function(){drawer.classList.remove('open');});
render();
`;

const CHECKOUT = `
const co=document.querySelector('.co');
const form=co.querySelector('form');
let discount=0;
function shipping(){return subtotal()>=FREE?0:7;}
function totals(){
  const sub=subtotal(),off=Math.round(sub*discount);
  document.getElementById('co-sub').textContent=sub+' ₾';
  document.getElementById('co-disc').textContent=(off?'−':'')+off+' ₾';
  document.getElementById('co-ship').textContent=shipping()?shipping()+' ₾':'უფასო';
  document.getElementById('co-total').textContent=(sub-off+shipping())+' ₾';
}
document.querySelector('.checkout').addEventListener('click',function(){
  if(!cart.length)return;drawer.classList.remove('open');
  co.querySelector('.co-step').hidden=false;co.querySelector('.co-done').hidden=true;
  totals();co.hidden=false;form.elements.name.focus();
});
window.closeCheckout=function(){co.hidden=true;};
co.addEventListener('click',function(e){if(e.target===co||e.target.classList.contains('co-x'))closeCheckout();});
co.querySelector('.promo-btn').addEventListener('click',function(){
  const code=form.elements.promo.value.trim().toUpperCase();const msg=co.querySelector('.promo-msg');
  if(code==='CODE10'){discount=.1;msg.textContent='კოდი მიღებულია · −10%';msg.className='promo-msg ok';}
  else{discount=0;msg.textContent=code?'კოდი არასწორია':'შეიყვანე კოდი';msg.className='promo-msg err';}
  totals();
});
form.addEventListener('submit',function(e){
  e.preventDefault();
  let ok=true;
  ['name','phone','addr'].forEach(function(n){const f=form.elements[n];const bad=!f.checkValidity();f.classList.toggle('bad',bad);if(bad&&ok){f.focus();ok=false;}});
  if(!ok)return toast('შეავსე ყველა ველი სწორად');
  document.getElementById('ord').textContent='#ORD-'+(840+cart.length*3);
  co.querySelector('.co-step').hidden=true;co.querySelector('.co-done').hidden=false;
  cart=[];discount=0;form.reset();co.querySelector('.promo-msg').textContent='';render();
});
co.querySelector('.again').addEventListener('click',closeCheckout);
`;

export const PRO_JS = { data: DATA, quick: QUICK, cartSimple: CART_SIMPLE, cart: CART, checkout: CHECKOUT };
