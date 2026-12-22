// Keep each form field limited to the kind of information it asks for.
const fieldRules = {
  name(field) {
    const cleaned = field.value.replace(/[^\p{L}\p{M} .\-'’]/gu, '')
    if (cleaned !== field.value) field.value = cleaned
    const letterCount = (field.value.match(/\p{L}/gu) || []).length
    field.setCustomValidity(field.value && letterCount < 2 ? 'Enter a name using at least two letters.' : '')
  },
  phone(field) {
    const cleaned = field.value.replace(/[^0-9+() \-]/g, '')
    if (cleaned !== field.value) field.value = cleaned
    const digits = field.value.replace(/\D/g, '')
    const plusIsValid = !field.value.includes('+') || field.value.trim().startsWith('+') && field.value.indexOf('+') === field.value.lastIndexOf('+')
    field.setCustomValidity(field.value && (!plusIsValid || digits.length < 7 || digits.length > 15)
      ? 'Enter a phone number with 7 to 15 digits. A + is allowed only at the beginning.' : '')
  }
}

function validatePurpose(field) {
  const rule = fieldRules[field.name]
  if (rule) rule(field)
}

document.addEventListener('input', event => {
  if (event.target.matches('input[name="name"], input[name="phone"]')) validatePurpose(event.target)
})

document.addEventListener('invalid', event => {
  if (event.target.matches('input[name="name"], input[name="phone"]')) validatePurpose(event.target)
}, true)

// Keep submissions on the page and preserve the fields during an outage.
document.addEventListener('submit', async event => {
  const form = event.target
  const recipient = 'rash.nasht8@gmail.com'
  if (form.action !== 'https://formsubmit.co/' + recipient) return
  event.preventDefault()
  if (form.dataset.sending || form.dataset.submitted) return
  const button = event.submitter || form.querySelector('button')
  const note = form.querySelector('small:last-child')
  if (note?.textContent.includes('FormSubmit')) note.hidden = true
  const data = new FormData(form)
  data.delete('_template')
  const report = form.querySelector('[data-report]') || document.createElement('div')
  report.dataset.report = 'true'
  report.setAttribute('role','status')
  report.style.cssText = 'grid-column:1/-1;line-height:1.55;margin:12px 0;font-size:15px;overflow-wrap:anywhere'
  button.after(report)
  report.textContent = 'Sending…'
  form.dataset.sending = 'true'
  button.disabled = true
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 90000)
  try {
    const response = await fetch('https://formsubmit.co/ajax/' + recipient, {
      method:'POST', body:data, headers:{Accept:'application/json'}, signal:controller.signal
    })
    if (!response.ok) throw new Error()
    const result = await response.json()
    if (![true,'true'].includes(result.success) || /activat|confirm your email|verify your email/i.test(result.message || '')) throw new Error()
    const checkout = form.classList.contains('checkout-layout')
    const message = checkout ? 'Thank you for your order! We’ll contact you to confirm the details.'
      : form.elements.namedItem('occasion') ? 'Thank you for your gift enquiry! We’ll be in touch soon.'
      : form.elements.namedItem('message') ? 'Thank you for your message! We’ll be in touch soon.'
      : 'Thank you for signing up!'
    report.textContent = message
    report.style.cssText += ';display:block;padding:18px 20px;background:#f9f3e9;color:#38251d;border-left:3px solid #aa5033;font-size:17px'
    if (!checkout) form.reset()
    else button.hidden = true
    if (checkout) form.dataset.submitted = 'true'
  } catch {
    report.textContent = 'We couldn’t confirm delivery. Your details are still here. Email '+recipient+' directly or '
    const link = document.createElement('a')
    link.textContent = 'open an email draft'
    link.style.textDecoration = 'underline'
    const lines = Array.from(data).filter(([key]) => !key.startsWith('_')).map(([k,v]) => k+' — '+v)
    link.href = 'mailto:'+recipient+'?subject='+encodeURIComponent(data.get('_subject') || 'Mata.chya')+'&body='+encodeURIComponent(lines.join('\r\n'))
    report.append(link,' and press Send in your email app.')
  } finally {
    clearTimeout(timer)
    delete form.dataset.sending
    button.disabled = !!form.dataset.submitted
    report.scrollIntoView({block:'nearest'})
    if (form.dataset.submitted) {
      form.querySelectorAll('input,select,textarea').forEach(field=>field.disabled=true)
      button.style.display='none'
    } else form.addEventListener('input',()=>report.remove(),{once:true})
  }
})

const $ = selector => document.querySelector(selector)
const path = location.pathname.replace(/\/index\.html$/,"").replace(/\/$/,'')
const slug = path.split('/').pop()
const money = amount => 'NPR '+amount.toLocaleString('en-US')
let cart={}
try{cart=JSON.parse(localStorage.getItem('mata-bag') || '{}')||{}}catch{}
const entries = Object.entries(products)
const selected = () => entries.filter(([id])=>Number.isInteger(cart[id]) && cart[id]>0)
function update(){
  try{localStorage.setItem('mata-bag',JSON.stringify(cart))}catch{}
  const count = selected().reduce((n,[id])=>n+cart[id],0)
  $('.cart-link span').textContent=count
  $('.cart-link').ariaLabel='Cart with '+count+' items'
}
update()
const toggle=$('[aria-label="Toggle menu"]')
const nav=$('.desktop-nav').cloneNode(true)
nav.className='mobile-nav'
nav.innerHTML+='<a href="/shop/#search">Search the collection</a>'
$('.site-header').append(nav)
function menu(open){
  nav.hidden=!open
  toggle.setAttribute('aria-expanded',String(open))
}
menu(false)
toggle.onclick=()=>menu(nav.hidden)
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
document.addEventListener('click',e=>{if(!toggle.contains(e.target))menu(false)})
const normalize=value=>value.toLowerCase().replace(/colou?r/g,'color').replace(/tea[ -]lights?/g,'tealight').replace(/soya/g,'soy').replace(/[^a-z0-9]+/g,' ').trim()
function matches(id,query){
 const documentText=normalize([products[id].slice(0,3).join(' '),descriptions[id],...Object.values(details[id])].join(' '))
 return normalize(query).split(' ').every(word=>documentText.includes(word.length>3 ? word.replace(/s$/,'') : word))
}
const trigger=$('button[aria-label="Search"]')
trigger.classList.remove('desktop-only')
const tray=document.createElement('div')
tray.className='header-search'
tray.hidden=true
tray.innerHTML=`<form class="container" role="search" action="/shop/" method="get">${trigger.innerHTML}<input type="search" name="q" placeholder="Search candles and gifts" aria-label="Search the collection" autocomplete="off"><button type="submit">Search</button><button type="button" aria-label="Close search">×</button></form><div class="container suggestions" aria-live="polite"></div>`
$('.site-header').append(tray)
const query=tray.querySelector('input')
function showSearch(open){
 menu(false)
 tray.hidden=!open
 trigger.setAttribute('aria-expanded',String(open))
 if(open){query.focus();query.select()}
}
trigger.onclick=()=>showSearch(tray.hidden)
tray.querySelector('[type=button]').onclick=()=>{showSearch(false);trigger.focus()}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!tray.hidden){showSearch(false);trigger.focus()}})
document.addEventListener('click',e=>{if(!tray.hidden&&!tray.contains(e.target)&&!trigger.contains(e.target)) showSearch(false)},true)
query.oninput=()=>{
 const found=entries.filter(([id])=>matches(id,query.value))
 $('.suggestions').innerHTML=!query.value.trim()?'':found.map(([id,[name,price,type,image]])=>`<a href="/product/${id}"><img src="${image}" alt=""><span>${name}</span><strong>${money(price)}</strong></a>`).join('')||'<p>No matching pieces. Try “teddy” or “tealight”.</p>'
}
const panel=$('.loading-state')
if(panel)panel.className='collection'
const bagIcon=$('.cart-link svg').outerHTML
const magnifier=$('[aria-label="Search"] svg').outerHTML
const empty=(title,body,link,label)=>`<div class="empty-state empty-state--page"><span>${bagIcon}</span><h1>${title}</h1><p>${body}</p><a class="button button--dark" href="${link}">${label}</a></div>`
if(path.startsWith('/shop')){
 const params=new URLSearchParams(location.search)
 const cat=slug==='shop'?params.get('category'):slug.replaceAll('-',' ')
 const categories=['Soy Wax Candles','Clay Pots','Glass Jars','Artisan Moulds','Gift Boxes']
 panel.innerHTML=`<div class="shop-layout"><aside class="filters" id="refine"><div class="filters__head"><h2>Refine</h2></div>
 <label>Category<select id="type"><option value="">All Products</option>${categories.map(x=>'<option>'+x+'</option>').join('')}</select></label>
 <label>Up to <output id="amount"></output><input id="limit" type="range" min="0" max="3500" step="10" value="3500"></label>
 <label class="check"><input type="checkbox" id="available"> In stock</label>
 <label class="check"><input type="checkbox" id="fresh"> New arrivals</label>
 <label class="check"><input type="checkbox" id="best"> Best sellers</label>
 <button id="reset" class="text-link">Reset filters</button>
 <button class="button button--dark button--full" id="apply">View results</button></aside>
 <div class="listing"><div class="shop-toolbar"><label class="search-field">${magnifier}<input id="search" type="search" placeholder="Search the collection" aria-label="Search products"></label>
 <button class="button button--outline filter-toggle" aria-controls="refine" aria-expanded="false"><svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" fill="none"><path d="M1 3h14M1 8h14M1 13h14M5 1v4M11 6v4M6 11v4"/></svg> Filters</button>
 <label class="sort-field">Sort<select id="sort"><option>Featured</option><option>Price low to high</option><option>Price high to low</option><option>Name A–Z</option></select></label></div>
 <p class="result-count" aria-live="polite"></p><div id="results"></div></div></div>`
 const search=$('#search'),type=$('#type'),limit=$('#limit'),sort=$('#sort')
 const defaultType=categories.find(c=>c.toLowerCase()===cat?.toLowerCase())||''
 type.value=defaultType
 search.value=params.get('q')||params.get('search')||''
 for(const key of ['limit','sort','available','fresh','best']){
  const field=$('#'+key)
  if(!params.has(key))continue
  if(field.type==='checkbox')field.checked=params.get(key)==='1'
  else if(field.type==='range'||Array.from(field.options).some(o=>o.value===params.get(key)))field.value=params.get(key)
 }
 function display(){
  $('#amount').textContent=money(+limit.value)
  const found=entries.filter(([id,[name,price,category]])=>
   (!type.value||type.value===category)&&price<=limit.value&&(!$('#available').checked||!arrivals.has(id))&&
   (!$('#fresh').checked||arrivals.has(id))&&(!$('#best').checked||bestSellers.has(id))&&matches(id,search.value))
  const state=new URLSearchParams()
  if(search.value.trim())state.set('q',search.value.trim())
  if(type.value)state.set('category',type.value)
  for(const key of ['limit','sort','available','fresh','best']){
   const field=$('#'+key)
   if(field.type==='checkbox'){if(field.checked)state.set(key,'1')}
   else if(field.value&&field.value!==field.defaultValue&&field.selectedIndex!==0)state.set(key,field.value)
  }
  if(slug==='shop')history.replaceState(null,'',location.pathname+(state.size?'?'+state:'')+location.hash)
  $('#apply').textContent='View '+found.length+(found.length===1?' result':' results')
  if(sort.selectedIndex)found.sort(([,a],[,b])=>sort.selectedIndex===3?a[0].localeCompare(b[0]):(a[1]-b[1])*(sort.selectedIndex===1?1:-1))
  $('.result-count').textContent=found.length+' handcrafted '+(found.length===1?'piece':'pieces')
  $('#results').innerHTML=found.length?`<div class="product-grid product-grid--shop">${found.map(([id,[name,price,category,image]])=>
   `<article class="product-card"><a class="product-card__image" href="/product/${id}"><img src="${image}" alt="${name}"><div class="badges">${arrivals.has(id)?'<span>Pre-order</span><span>New</span>':''}${id==='mayur-festive-candle'?'<span>Sale</span>':''}</div><span class="quick-view">View product</span></a>
   <div class="product-card__body"><p class="eyebrow">${category}</p><h3><a href="/product/${id}">${name}</a></h3><p>${descriptions[id]}</p>
   <div class="product-card__footer"><div class="price">${money(price)}${id==='mayur-festive-candle'?'<del>NPR 750</del>':''}</div><button class="round-add"  data-add="${id}" aria-label="Add ${name} to cart">${bagIcon}</button></div></div></article>`).join('')}</div>`:empty('No matches','Try a different collection or ask us about a custom piece.','/shop','Browse all pieces')
 }
 panel.oninput=display
 panel.onchange=display
 $('#reset').onclick=()=>{
  type.value=search.value=''
  limit.value=3500;sort.selectedIndex=0;$('#available').checked=$('#fresh').checked=$('#best').checked=false
  display()
 }
 function refine(open){
  $('.filters').classList.toggle('filters--open',open)
  $('.filter-toggle').setAttribute('aria-expanded',String(open))
  $(open?'#refine':'.listing').scrollIntoView({block:'start'})
 }
 $('.filter-toggle').onclick=()=>{
   if(matchMedia('(min-width:961px)').matches){
     const hidden=$('.shop-layout').classList.toggle('collapsed')
     $('.filter-toggle').setAttribute('aria-expanded',String(!hidden))
   }else refine(!$('.filters').classList.contains('filters--open'))
 }
 if(matchMedia('(min-width:961px)').matches)$('.filter-toggle').setAttribute('aria-expanded','true')
 $('#apply').onclick=()=>refine(false)
 search.onkeydown=e=>{if(e.key==='Enter'){display();search.blur();$('.listing').scrollIntoView()}}
 display()
 if(location.hash==='#search'||params.has('q')||params.has('search')){
  if(location.hash==='#search')search.focus()
  requestAnimationFrame(()=>$('.listing').scrollIntoView())
 }
}
function renderBag(){
 const items=selected()
 if(!items.length){panel.innerHTML=empty('Your cart is empty','Explore our handmade candles and gifts to find a little warmth for your home.','/shop','Explore the shop');return}
 const subtotal=items.reduce((n,[id,p])=>n+p[1]*cart[id],0)
 const shipping=subtotal>3500?0:150
 if(path==='/checkout'){
  const provinces=['Koshi','Madhesh','Bagmati','Gandaki','Lumbini','Karnali','Sudurpashchim']
  panel.innerHTML=`<form class="checkout-layout" action="https://formsubmit.co/rash.nasht8@gmail.com" method="post">
   <section class="checkout-form">
    <p class="eyebrow">Checkout</p><h1>Almost Yours.</h1>
    <p>Complete your details below and we'll take care of the rest.</p>
    <input type="hidden" name="_subject" value="Mata.chya | Cash on delivery order">
    <input type="hidden" name="_template" value="table">
    <input type="hidden" name="order">
    <input type="hidden" name="subtotal" value="${money(subtotal)}">
    <input type="hidden" name="delivery" value="${money(shipping)}">
    <input type="hidden" name="grand_total" value="${money(subtotal+shipping)}">
    <div class="form-grid">
     <label>Full name<input name="name" autocomplete="name" placeholder="Your full name" required minlength="2" maxlength="100" pattern="[^0-9]*" title="Use letters, spaces, apostrophes, periods, or hyphens only"></label>
     <label>Mobile number<input type="tel" name="phone" autocomplete="tel" inputmode="tel" placeholder="+977 98XXXXXXXX" required minlength="7" maxlength="22" title="Enter 7 to 15 digits; spaces, parentheses, hyphens, and an initial + are allowed"></label>
     <label>Email <span>(optional)</span><input type="email" name="email" autocomplete="email" placeholder="you@example.com" maxlength="254"></label>
     <label>Province<select name="province" autocomplete="address-level1" required><option value="">Select province</option>${provinces.map(p=>'<option>'+p+'</option>').join('')}</select></label>
     <label>City<input name="city" autocomplete="address-level2" placeholder="Your city" required minlength="2" maxlength="100"></label>
     <label>Nearby landmark<input name="landmark" placeholder="A nearby landmark" required minlength="2" maxlength="150"></label>
     <label class="full">Delivery address<textarea name="address" rows="3" autocomplete="street-address" placeholder="Street, area, ward, and house details" required minlength="5" maxlength="500"></textarea></label>
     <label class="full">Order notes <span>(optional)</span><textarea name="notes" rows="3" maxlength="1000" placeholder="Gift note, delivery preference, or anything we should know"></textarea></label>
    </div>
    <fieldset class="payment-field"><legend>Payment method</legend>
     <label><input type="radio" name="payment" value="Cash on Delivery" checked required><span><strong>Cash on Delivery</strong><small>Pay when your order arrives.</small></span></label>
     <p><svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="8" width="14" height="10" rx="2"/><path d="M6 8V6a4 4 0 0 1 8 0v2M10 12v3"/></svg>Online payments are unavailable. No card information is collected or stored.</p>
    </fieldset>
   </section>
   <aside class="order-summary">
    <p class="eyebrow">Order summary</p>
    ${items.map(([id,[name,price]])=>`<div class="summary-item"><span>${name} × ${cart[id]}</span><strong>${money(price*cart[id])}</strong></div>`).join('')}
    <div><span>Subtotal</span><strong>${money(subtotal)}</strong></div>
    <div><span>Delivery</span><strong>${shipping?money(shipping):'Free'}</strong></div>
    <div><span>Discount</span><strong>—</strong></div>
    <div class="summary-total"><span>Grand total</span><strong>${money(subtotal+shipping)}</strong></div>
    <button type="submit" class="button button--clay button--full">Place my order</button>
    <small>FormSubmit sends your order details to Mata.chya for confirmation. Pay on delivery.</small>
   </aside></form>`
  $('[name=order]').value=items.map(([id,[name,price]])=>name+' × '+cart[id]+' — '+money(price*cart[id])).join('\n')
  const name=$('[name=name]'),phone=$('[name=phone]')
  ;[name,phone].forEach(validatePurpose)
  return
 }
 panel.innerHTML=`<div class="cart-layout"><div><p class="eyebrow">Your little box of warmth</p><h1>You're almost there.</h1><p>Review your favourites and complete your order when you're ready.</p>${items.map(([id,[name,price,type,image]])=>
  `<article class="cart-item"><a class="cart-item__image" href="/product/${id}"><img src="${image}" alt="${name}"></a><div><p class="eyebrow">${type}</p><h2><a href="/product/${id}">${name}</a></h2><span>${money(price)}</span><div class="cart-item__actions"><div class="quantity"><button aria-label="Decrease ${name}" data-minus="${id}">−</button><span>${cart[id]}</span><button aria-label="Increase ${name}" data-add="${id}">+</button></div><button class="text-link" data-remove="${id}"><svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor"><path d="M1 4h14M6 4V2h4v2M3 4l1 10h8l1-10M6 6v6M10 6v6"/></svg> Remove</button></div></div><strong>${money(price*cart[id])}</strong></article>`).join('')}</div>
  <aside class="cart-summary"><p class="eyebrow">Your order</p><h2>Summary</h2>
  <div><span>Subtotal</span><strong>${money(subtotal)}</strong></div>
  <div><span>Estimated delivery</span><span>Calculated at checkout</span></div>
  <div class="cart-total"><span>Estimated total</span><strong>${money(subtotal)}</strong></div>
  <small>Taxes, discounts and delivery are confirmed at checkout.</small>
  <a class="button button--clay button--full" href="/checkout">Proceed to checkout <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor"><path d="M2 9h13M10 4l5 5-5 5"/></svg></a>
  <p class="center"><a class="text-link" href="/shop">Continue shopping</a></p></aside></div>`
}
if(['/cart','/checkout'].includes(path))renderBag()
const notice=document.createElement('div')
notice.className='notice'
notice.hidden=true
notice.setAttribute('role','status')
document.body.append(notice)
let timer
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 const q=$('.product-info .quantity span')
 if(q&&b.closest('.quantity')){q.textContent=Math.max(1,+q.textContent+(b.ariaLabel.startsWith('Increase')?1:-1));return}
 const buy=b.matches('.product-info .button--clay')
 const detail=buy||b.matches('.purchase-row .button')
 const id=b.dataset.add||b.dataset.minus||b.dataset.remove||(detail?slug:b.closest('.product-card')?.querySelector('a')?.pathname.split('/').filter(Boolean).pop())
 if(!Object.hasOwn(products,id))return
 cart[id]=b.dataset.remove?0:(cart[id]||0)+(b.dataset.minus?-1:detail?+q.textContent:1)
 update()
 if(path==='/cart')renderBag()
 else if(buy)location.href='/checkout'
 else{
  notice.innerHTML=products[id][0]+' added <a href="/cart">View cart →</a>'
  notice.hidden=false
  clearTimeout(timer)
  timer=setTimeout(()=>notice.hidden=true,3300)
 }
})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
