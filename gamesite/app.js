// tabs
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('nav button,.tab').forEach(e=>e.classList.remove('on'));
  b.classList.add('on');document.getElementById(b.dataset.tab).classList.add('on');
  if(b.dataset.tab!=='games')Games.stop();
});
// games
const $=id=>document.getElementById(id);
let cur=null;
function launch(n){cur=n;$('stage').hidden=false;$('title').textContent=n;Games.start(n,$('cv'),s=>$('score').textContent=s);}
document.querySelectorAll('.card').forEach(c=>c.onclick=()=>launch(c.dataset.game));
$('restart').onclick=()=>cur&&launch(cur);
$('close').onclick=()=>{Games.stop();$('stage').hidden=true;};
// videos (official YouTube embed)
function ytId(s){s=s.trim();const m=s.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/);return m?m[1]:(/^[\w-]{11}$/.test(s)?s:null);}
let saved=JSON.parse(localStorage.getItem('saved')||'[]');
function play(id){$('vframe').src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1';}
function render(){$('saved').innerHTML='';saved.forEach((id,i)=>{const li=document.createElement('li');
  li.innerHTML='<a>'+id+'</a><button>remove</button>';li.firstChild.onclick=()=>play(id);
  li.lastChild.onclick=()=>{saved.splice(i,1);localStorage.setItem('saved',JSON.stringify(saved));render();};$('saved').append(li);});}
$('vform').onsubmit=e=>{e.preventDefault();const id=ytId($('vurl').value);if(!id)return alert('not a valid YouTube link');
  play(id);if(!saved.includes(id)){saved.unshift(id);localStorage.setItem('saved',JSON.stringify(saved));render();}$('vurl').value='';};
render();
