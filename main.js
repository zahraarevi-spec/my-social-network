import { createClient } from '@supabase/supabase-js';
import './style.css';

// Add your Supabase project URL and anon key in this file.
// Never put a service_role key in browser code.
const SUPABASE_URL = 'https://yndgwzhexvddtrzegzgp.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_xIIeisNC9OGn6l1xeVUDoA_bgPNggAp';
const configured = SUPABASE_URL.startsWith('https://') && !SUPABASE_URL.includes('YOUR_') && !SUPABASE_ANON_KEY.includes('YOUR_');
const supabase = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const app = document.querySelector('#app');
let user = null;
let profile = null;
let posts = [];
let authMode = 'login';

const esc = (s='') => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const initials = (name='کاربر') => esc(name.trim().split(/\s+/).slice(0,2).map(x=>x[0]||'').join(''));
const avatar = (name, url) => url
  ? `<img class="avatar" src="${esc(url)}" alt="">`
  : `<div class="avatar avatar-fallback">${initials(name)}</div>`;

function shell(content) {
  app.innerHTML = `
    <header class="topbar">
      <div class="brand"><span class="brand-mark">s</span><span>social</span></div>
      <div class="search">⌕ <span>جستجو در سوشال</span></div>
      <div class="top-actions"><span class="top-icon">⌂</span><span class="top-icon">♧</span><span class="top-icon">●</span>${user ? `<button id="logout" class="logout">خروج</button>` : ''}</div>
    </header>
    ${content}
    <footer>Social · یک شبکه اجتماعی مستقل</footer>`;
  document.querySelector('#logout')?.addEventListener('click', async () => { await supabase.auth.signOut(); });
}

function setupNotice() {
  shell(`<main class="setup"><div class="setup-card"><div class="brand-mark big">s</div>
    <h1>شبکه اجتماعی شما آماده پیکربندی است</h1>
    <p>برای فعال شدن ثبت‌نام، ورود و ذخیره‌سازی واقعی، پروژه Supabase را بسازید و دو مقدار تنظیمات را در <code>src/main.js</code> قرار دهید.</p>
    <ol><li>در <a href="https://supabase.com" target="_blank" rel="noreferrer">Supabase</a> یک پروژه بسازید.</li><li>SQL داخل فایل <code>supabase/schema.sql</code> را در SQL Editor اجرا کنید.</li><li>Project URL و anon/public key را در بالای <code>src/main.js</code> جایگزین کنید.</li><li>دستور <code>npm install</code> و سپس <code>npm run dev</code> را اجرا کنید.</li></ol>
    <p class="muted">کلید service_role را هرگز در این برنامه یا مرورگر قرار ندهید.</p>
  </div></main>`);
}

function authView() {
  shell(`<main class="auth-layout"><section class="intro"><div class="brand-mark big">s</div><h1>با آدم‌ها و علایقت در ارتباط بمان.</h1><p>جای خودت را در جامعه‌ای تازه پیدا کن.</p></section>
  <form id="authForm" class="auth-card">
    <h2>${authMode === 'login' ? 'ورود به حساب' : 'ساخت حساب جدید'}</h2>
    ${authMode === 'signup' ? '<input name="name" placeholder="نام نمایشی" required maxlength="60">' : ''}
    <input name="email" type="email" placeholder="ایمیل" required>
    <input name="password" type="password" placeholder="رمز عبور (حداقل ۶ کاراکتر)" minlength="6" required>
    <button class="primary" type="submit">${authMode === 'login' ? 'ورود' : 'ثبت‌نام'}</button>
    <p id="authError" class="error"></p>
    <button id="switchAuth" class="switch" type="button">${authMode === 'login' ? 'حساب نداری؟ ثبت‌نام کن' : 'قبلاً حساب ساخته‌ای؟ وارد شو'}</button>
  </form></main>`);
  document.querySelector('#switchAuth').onclick = () => { authMode = authMode === 'login' ? 'signup' : 'login'; authView(); };
  document.querySelector('#authForm').onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = fd.get('email'), password = fd.get('password');
    const err = document.querySelector('#authError');
    err.textContent = 'در حال انجام…';
    const result = authMode === 'login'
      ? await supabase.auth.signInWithPassword({email, password})
      : await supabase.auth.signUp({email, password, options:{data:{display_name:fd.get('name')}}});
    if (result.error) err.textContent = result.error.message;
    else if (authMode === 'signup' && !result.data.session) err.textContent = 'حساب ساخته شد. ایمیل خود را برای تأیید بررسی کنید.';
  };
}

function feedView() {
  shell(`<div class="layout">
    <aside class="left-rail">
      <div class="rail-user">${avatar(profile?.display_name, profile?.avatar_url)}<b>${esc(profile?.display_name || user.email)}</b></div>
      <div class="rail-item active">⌂ <span>صفحه اصلی</span></div><div class="rail-item">♧ <span>دوستان</span></div>
      <div class="rail-item">▣ <span>گروه‌ها</span></div><div class="rail-item">▤ <span>ویدیوها</span></div>
      <div class="rail-item">▦ <span>ذخیره‌شده‌ها</span></div>
    </aside>
    <main class="feed">
      <section class="composer card">
        <div class="composer-top">${avatar(profile?.display_name, profile?.avatar_url)}<input id="postText" placeholder="چه چیزی در ذهن داری؟" maxlength="5000"></div>
        <div class="composer-bottom"><label class="photo-action">▧ عکس <input id="postImage" type="url" placeholder="آدرس تصویر (اختیاری)"></label><button id="publish" class="primary small">انتشار</button></div>
        <p id="postError" class="error"></p>
      </section>
      <div id="posts">${renderPosts()}</div>
    </main>
    <aside class="right-rail"><section class="card side-card"><h3>رویدادها</h3><p class="muted">فعلاً رویدادی ندارید.</p></section><section class="card side-card"><h3>مخاطبان</h3><p class="muted">به‌زودی دوستان شما اینجا نمایش داده می‌شوند.</p></section></aside>
  </div>`);
  document.querySelector('#publish').onclick = publishPost;
  document.querySelector('#postText').addEventListener('keydown', e => { if(e.key==='Enter' && (e.ctrlKey||e.metaKey)) publishPost(); });
  document.querySelectorAll('[data-like]').forEach(b => b.onclick = () => toggleLike(b.dataset.like));
  document.querySelectorAll('[data-comment]').forEach(f => f.onsubmit = submitComment);
}

function renderPosts() {
  if (!posts.length) return `<div class="empty card"><div class="empty-icon">✦</div><h3>هنوز پستی وجود ندارد</h3><p>اولین پست را منتشر کنید.</p></div>`;
  return posts.map(p => `<article class="card post">
    <div class="post-head">${avatar(p.profiles?.display_name, p.profiles?.avatar_url)}<div><b>${esc(p.profiles?.display_name || 'کاربر')}</b><small>${new Date(p.created_at).toLocaleString('fa-IR')}</small></div><span class="more">•••</span></div>
    ${p.body ? `<p class="post-body">${esc(p.body).replace(/\n/g,'<br>')}</p>` : ''}
    ${p.image_url ? `<img class="post-image" src="${esc(p.image_url)}" alt="تصویر پست" loading="lazy">` : ''}
    <div class="post-stats"><span>♥ ${p.likes_count || 0} پسند</span><span>${p.comments_count || 0} دیدگاه</span></div>
    <div class="post-actions"><button data-like="${p.id}">♡ پسندیدن</button><button onclick="document.getElementById('comment-${p.id}').focus()">▢ دیدگاه</button><button>↗ اشتراک‌گذاری</button></div>
    <form class="comment-form" data-comment="${p.id}"><input id="comment-${p.id}" name="body" placeholder="یک دیدگاه بنویس…" maxlength="1000" required><button>ارسال</button></form>
    ${(p.comments || []).map(c=>`<div class="comment">${avatar(c.profiles?.display_name)}<div><b>${esc(c.profiles?.display_name || 'کاربر')}</b><p>${esc(c.body)}</p></div></div>`).join('')}
  </article>`).join('');
}

async function loadFeed() {
  const {data, error} = await supabase.from('posts').select('*, profiles(display_name,avatar_url), likes(count), comments(id,body,created_at,profiles(display_name))').order('created_at',{ascending:false}).limit(40);
  if (error) { console.error(error); return; }
  posts = (data || []).map(p => ({...p, likes_count:p.likes?.[0]?.count || 0, comments_count:p.comments?.length || 0}));
  feedView();
}

async function publishPost() {
  const body = document.querySelector('#postText').value.trim();
  const image_url = document.querySelector('#postImage').value.trim() || null;
  const errorEl = document.querySelector('#postError');
  if (!body && !image_url) { errorEl.textContent = 'متن یا نشانی تصویر وارد کنید.'; return; }
  const {error} = await supabase.from('posts').insert({user_id:user.id, body, image_url});
  if (error) errorEl.textContent = error.message;
  else loadFeed();
}

async function toggleLike(postId) {
  const {data:existing} = await supabase.from('likes').select('id').eq('post_id',postId).eq('user_id',user.id).maybeSingle();
  const result = existing
    ? await supabase.from('likes').delete().eq('id',existing.id)
    : await supabase.from('likes').insert({post_id:postId,user_id:user.id});
  if (result.error) alert(result.error.message); else loadFeed();
}

async function submitComment(e) {
  e.preventDefault();
  const post_id = e.currentTarget.dataset.comment;
  const body = new FormData(e.currentTarget).get('body').trim();
  if (!body) return;
  const {error} = await supabase.from('comments').insert({post_id,user_id:user.id,body});
  if (error) alert(error.message); else loadFeed();
}

async function boot() {
  if (!configured) return setupNotice();
  const {data:{session}} = await supabase.auth.getSession();
  user = session?.user || null;
  if (!user) return authView();
  const {data:p} = await supabase.from('profiles').select('*').eq('id',user.id).maybeSingle();
  profile = p || {display_name:user.user_metadata?.display_name || user.email};
  await loadFeed();
  supabase.auth.onAuthStateChange((_event, session) => { user = session?.user || null; if(!user) authView(); });
  supabase.channel('feed-changes').on('postgres_changes',{event:'*',schema:'public',table:'posts'},()=>loadFeed()).subscribe();
}
boot();
