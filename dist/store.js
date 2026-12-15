const $ = selector => document.querySelector(selector)
const path = location.pathname.replace(/\/$/,'')
const slug = path.split('/').pop()
const money = amount => 'NPR '+amount.toLocaleString('en-US')
const cart = JSON.parse(localStorage.getItem('mata-bag') || '{}')
const entries = Object.entries(products)
const selected = () => entries.filter(([id])=>Number.isInteger(cart[id]) && cart[id]>0)
function update(){
  localStorage.setItem('mata-bag',JSON.stringify(cart))
  const count = selected().reduce((n,[id])=>n+cart[id],0)
  $('.cart-link span').textContent=count
  $('.cart-link').ariaLabel='Cart with '+count+' items'
}
update()
$('[aria-label="Toggle menu"]').onclick=e=>e.currentTarget.ariaExpanded=$('.desktop-nav').classList.toggle('open')
$('button[aria-label="Search"]').onclick=()=>location.href='/shop/#search'
const panel=$('.loading-state')
if(panel) panel.className='collection'
if(path.startsWith('/shop')){
  const category = slug==='shop' ? new URLSearchParams(location.search).get('category') : slug.replaceAll('-',' ')
  panel.innerHTML='<input id="search" type="search" class="lookup" placeholder="Search candles and gifts" aria-label="Search products"><div class="product-grid"></div>'
  const input=$('#search')
  function display(){
    const found=entries.filter(([id,[name,price,type]])=>
      (!category || type.toLowerCase()===category.toLowerCase()) && (name+' '+type).toLowerCase().includes(input.value.trim().toLowerCase()))
    panel.lastElementChild.innerHTML=found.map(([id,[name,price,type,image]])=>
      `<article class="product-card"><a class="product-card__image" href="/product/${id}"><img style="width:100%;height:100%;object-fit:cover" src="${image}" alt="${name}"></a><p class="eyebrow">${type}</p><h3><a href="/product/${id}">${name}</a></h3><p>${money(price)}</p><button class="button button--dark" data-add="${id}">Add to cart</button></article>`).join('') || '<p>No matching items. <a class="text-link" href="/shop">Browse all gifts and candles</a></p>'
  }
  input.oninput=display
  display()
  if(location.hash==='#search') input.focus()
}
if(path==='/cart'){
  const items=selected()
  panel.innerHTML='<h1>Your cart</h1>'+items.map(([id,[name,price,type,image]])=>
    `<div class="basket"><img src="${image}" alt=""><a href="/product/${id}">${name}</a><button aria-label="Decrease ${name}" data-minus="${id}">−</button>${cart[id]}<button aria-label="Increase ${name}" data-add="${id}">+</button>${money(price*cart[id])}</div>`).join('')+
    (items.length?`<h3 style="margin:24px 0">Subtotal · ${money(items.reduce((n,[id,p])=>n+p[1]*cart[id],0))}</h3><p>We’ll confirm availability, shipping and payment by email.</p><a class="button button--dark" href="/contact/?order=1">Request order</a>`:'<p>Your bag is empty.</p> <a href="/shop" class="button button--dark">Shop the collection</a>')
}
if(path==='/contact' && location.search==='?order=1'){
  $('[name=subject]').value='Order request'
  $('[name=message]').value=selected().map(([id,[name,price]])=>name+' × '+cart[id]+' — '+money(price*cart[id])).join('\n')
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  const q=$('.quantity span')
  if(b.closest('.quantity')){q.textContent=Math.max(1,+q.textContent+(b.ariaLabel.startsWith('Increase')?1:-1));return}
  const buy=b.matches('.product-info .button--clay')
  const detail=buy||b.matches('.purchase-row .button')
  const id=b.dataset.add||b.dataset.minus||(detail?slug:b.closest('.product-card')?.querySelector('a')?.pathname.split('/').pop())
  if(!Object.hasOwn(products,id))return
  cart[id]=(cart[id]||0)+(b.dataset.minus?-1:detail?+q.textContent:1)
  update()
  if(path==='/cart')location.reload()
  else if(buy)location.href='/cart'
  else {b.textContent='✓ Added';if(b.matches('.round-add'))b.textContent='✓'}
})
