(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const KEY = 'little-yin-book-v1';
  let state = { name: '', history: [], favorites: [] };
  let storageOK = true;
  const validEntry = item => item && typeof item.id === 'string' && typeof item.name === 'string' && typeof item.question === 'string' && Number.isFinite(item.time) && ANSWERS.some(answer => answer.id === item.answerId);
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && typeof saved === 'object') state = {name: typeof saved.name === 'string' ? saved.name.slice(0,30) : '', history: Array.isArray(saved.history) ? saved.history.filter(validEntry).slice(0,100) : [], favorites: Array.isArray(saved.favorites) ? saved.favorites.filter(validEntry) : []};
  } catch { storageOK = false; }
  let category = '全部', current = null, busy = false, libraryMode = 'history', toastTimer;
  const bags = new Map(), previous = new Map();
  const answerFor = entry => ANSWERS.find(answer => answer.id === entry.answerId);
  function toast(message) { $('toast').textContent=message; $('toast').classList.add('visible'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),2800); }
  function save() { try {localStorage.setItem(KEY,JSON.stringify(state));storageOK=true;} catch {storageOK=false;toast('浏览器暂时无法保存，记录仅在本次打开期间保留');} updateCounts(); }
  function updateCounts() { $('historyCount').textContent=state.history.length; $('favoriteCount').textContent=state.favorites.length; }
  function randomInt(limit) {
    if (globalThis.crypto?.getRandomValues) {
      const array=new Uint32Array(1), ceiling=4294967296-4294967296%limit;
      do {crypto.getRandomValues(array);} while(array[0]>=ceiling);
      return array[0]%limit;
    }
    return Math.floor(Math.random()*limit);
  }
  function pick() {
    let bag=bags.get(category);
    if (!bag?.length) {
      bag=ANSWERS.filter(answer=>category==='全部'||answer.category===category).slice();
      for(let i=bag.length-1;i>0;i--){const j=randomInt(i+1);[bag[i],bag[j]]=[bag[j],bag[i]];}
      if(bag.length>1 && bag[bag.length-1].id===previous.get(category)){[bag[0],bag[bag.length-1]]=[bag[bag.length-1],bag[0]];}
      bags.set(category,bag);
    }
    if(bag.length>1 && bag[bag.length-1].id===current?.answerId){[bag[0],bag[bag.length-1]]=[bag[bag.length-1],bag[0]];}
    const answer=bag.pop();previous.set(category,answer.id);return answer;
  }
  function updateFavorite() { const selected=current && state.favorites.some(entry=>entry.id===current.id); $('favoriteButton').setAttribute('aria-pressed',String(Boolean(selected)));$('favoriteButton').textContent=selected?'♥ 已收藏':'♡ 收藏这一页'; }
  function toggleFavorite(entry) {
    const index=state.favorites.findIndex(item=>item.id===entry.id);
    if(index>=0){state.favorites.splice(index,1);toast('已取消收藏');}else{state.favorites.unshift(entry);toast('这一页已收藏');}
    save();updateFavorite();
  }
  $('name').value=state.name;
  $('name').addEventListener('input',()=>{$('name').setCustomValidity('');});
  $('question').addEventListener('input',()=>{$('question').setCustomValidity('');$('counter').textContent=$('question').value.length+' / 200';});
  $('categories').addEventListener('click',event=>{const button=event.target.closest('[data-category]');if(!button||busy)return;category=button.dataset.category;document.querySelectorAll('[data-category]').forEach(item=>{const selected=item===button;item.classList.toggle('selected',selected);item.setAttribute('aria-pressed',String(selected));});});
  $('questionForm').addEventListener('submit',async event=>{
    event.preventDefault();if(busy)return;
    const name=$('name').value.trim(),question=$('question').value.trim();
    if(!name){$('name').setCustomValidity('请先输入你的名字');$('name').reportValidity();return;}
    if(!question){$('question').setCustomValidity('请写下想要询问的事情');$('question').reportValidity();return;}
    busy=true;$('drawButton').disabled=true;$('drawButton').textContent='正在为你翻页…';$('book').classList.add('turning');
    const answer=pick();
    await new Promise(resolve=>setTimeout(resolve,matchMedia('(prefers-reduced-motion: reduce)').matches?0:650));
    current={id:globalThis.crypto?.randomUUID?.() || Date.now()+'-'+Math.random().toString(36).slice(2),name,question,answerId:answer.id,time:Date.now()};
    state.name=name;state.history.unshift(current);state.history=state.history.slice(0,100);save();
    $('answerName').textContent=name;$('answerQuestion').textContent='“'+question+'”';$('answerText').textContent=answer.text;$('answerCategory').textContent='— '+answer.category+' · 此刻的灵感 —';
    $('cover').hidden=true;$('answerPage').hidden=false;$('book').classList.remove('turning');$('book').classList.add('open');updateFavorite();
    $('bookCaption').textContent='轻轻读一遍，听听心里的回应。';
    $('drawButton').disabled=false;$('drawButton').textContent='✧  再翻一页';busy=false;
    if(innerWidth<=760)$('book').closest('.book-area').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
  });
  $('favoriteButton').addEventListener('click',()=>{if(current)toggleFavorite(current);});
  $('copyButton').addEventListener('click',async()=>{
    if(!current)return;const text=`给 ${current.name} 的一页\n问：${current.question}\n答：${answerFor(current).text}\n—— 答案之书`;
    try {await navigator.clipboard.writeText(text);toast('已复制问题和答案');}
    catch {const field=document.createElement('textarea');field.value=text;field.style.cssText='position:fixed;top:0;left:0;opacity:0';document.body.append(field);field.select();try{if(!document.execCommand('copy'))throw new Error();toast('已复制问题和答案');}catch{toast('复制未成功，可长按答案文字进行复制');}field.remove();}
  });
  function renderLibrary() {
    const favorite=libraryMode==='favorites',items=state[libraryMode];$('libraryTitle').textContent=favorite?'我的收藏':'翻阅足迹';$('libraryNote').textContent=favorite?'留下那些，与你共鸣的句子。':'最近 100 次提问，只保存在当前浏览器。';$('clearHistory').hidden=favorite||!items.length;$('libraryList').replaceChildren();
    if(!items.length){const empty=document.createElement('p');empty.className='empty';empty.textContent=favorite?'还没有收藏。遇到喜欢的答案，记得留下它。':'还没有翻阅记录。写下第一件心事吧。';$('libraryList').append(empty);return;}
    items.forEach(entry=>{const card=document.createElement('article');card.className='entry';const meta=document.createElement('p');meta.className='entry-meta';meta.textContent=entry.name+' · '+new Date(entry.time).toLocaleString('zh-CN',{month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'});const question=document.createElement('p');question.className='entry-question';question.textContent=entry.question;const answer=document.createElement('p');answer.className='entry-answer';answer.textContent=answerFor(entry).text;const button=document.createElement('button');const selected=state.favorites.some(item=>item.id===entry.id);button.textContent=selected?'♥ 取消收藏':'♡ 收藏';button.setAttribute('aria-pressed',String(selected));button.addEventListener('click',()=>{toggleFavorite(entry);renderLibrary();});card.append(meta,question,answer,button);$('libraryList').append(card);});
  }
  function openLibrary(mode){libraryMode=mode;renderLibrary();$('libraryDialog').showModal();}
  $('historyButton').addEventListener('click',()=>openLibrary('history'));$('favoritesButton').addEventListener('click',()=>openLibrary('favorites'));
  $('clearHistory').addEventListener('click',()=>{if(confirm('清空当前浏览器的全部翻阅记录？收藏会保留。')){state.history=[];save();renderLibrary();toast('翻阅记录已清空，收藏已保留');}});
  $('helpButton').addEventListener('click',()=>$('helpDialog').showModal());document.querySelectorAll('[data-close]').forEach(button=>button.addEventListener('click',()=>$(button.dataset.close).close()));
  updateCounts();if(!storageOK)toast('浏览器存储不可用，记录仅在本次打开期间保留');
  if('serviceWorker' in navigator && location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
