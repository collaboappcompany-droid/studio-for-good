(() => {
  'use strict';
  const track = document.querySelector('.track');
  const dialog = document.querySelector('.note-dialog');
  const canDialog = dialog && typeof dialog.showModal === 'function';
  // Keep the document's native links and studio notes available without dialog support.
  if (canDialog) document.documentElement.classList.add('js');
  const header = document.querySelector('.header');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scrollStyle = () => reducedMotion.matches ? 'instant' : 'smooth';
  const previous = document.querySelector('[data-scroll="-1"]');
  const next = document.querySelector('[data-scroll="1"]');
  const position = document.querySelector('.row-position');
  let frame = 0;
  if (track) {
    const updateControls = () => {
      const items = [...track.children];
      const max = track.scrollWidth - track.clientWidth;
      previous.disabled = track.scrollLeft <= 3;
      next.disabled = track.scrollLeft >= max - 3;
      const nearest = items.reduce((best, item, i) => Math.abs(item.offsetLeft - items[0].offsetLeft - track.scrollLeft) < Math.abs(items[best].offsetLeft - items[0].offsetLeft - track.scrollLeft) ? i : best, 0);
      position.textContent = `${String(nearest + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
    };
    const move = direction => {
      const step = track.children[1].offsetLeft - track.children[0].offsetLeft;
      track.scrollBy({left: direction * step, behavior: scrollStyle()});
    };
    document.querySelectorAll('[data-scroll]').forEach(button => button.addEventListener('click', () => move(Number(button.dataset.scroll))));
    track.addEventListener('keydown', event => {
      // Never intercept link activation or browser shortcuts.
      if (event.target !== track || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault(); move(event.key === 'ArrowRight' ? 1 : -1);
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault(); track.scrollTo({left: event.key === 'Home' ? 0 : track.scrollWidth, behavior: scrollStyle()});
      }
    });
    track.addEventListener('scroll', () => {
      cancelAnimationFrame(frame); frame = requestAnimationFrame(updateControls);
    }, {passive: true});
    window.addEventListener('resize', updateControls);
    if (window.ResizeObserver) new ResizeObserver(updateControls).observe(track);
    document.fonts?.ready.then(updateControls);
    updateControls();
  }
  const updateHeader = () => header.classList.toggle('scrolled', window.scrollY > 40);
  window.addEventListener('scroll', updateHeader, {passive: true});
  updateHeader();
  const hero = document.querySelector('.hero');
  const player = document.querySelector('.hero-player');
  const poster = document.querySelector('.hero-poster');
  const pauseButton = document.querySelector('.hero-motion');
  const muteButton = document.querySelector('.billboard-mute');
  const watch = document.querySelector('.featured-watch');
  const slides = [{id:'UwECZYNUYkA',title:'ONIJA',file:'onija',duration:10.1},{id:'2oeLH7cJjDM',title:'LOST JUDGEMENT',file:'lost-judgement',duration:10.541666667}];
  const indicators = [...document.querySelectorAll('[data-slide]')];
  const interval = 14000;
  let active = 0, paused = false, muted = true, hovered = false, focused = false;
  try {muted = sessionStorage.getItem('sfg-sound') !== 'on';} catch {}
  let timer, remaining = interval, started = 0;
  const dialogOpen = () => Boolean(document.querySelector('dialog[open]'));
  const suspended = () => paused || reducedMotion.matches || document.hidden || hovered || focused || dialogOpen();
  const resetPlayer = () => {
    const video=player.querySelector('video');
    if(video){video.pause();video.currentTime=0;video.removeAttribute('src');video.load();}
    player.replaceChildren();
  };
  const syncVideo = () => {
    if(reducedMotion.matches){resetPlayer();return;}
    let video=player.querySelector('video');
    if(!video || video.dataset.slide !== String(active)) {
      resetPlayer();video=document.createElement('video');
      video.dataset.slide=String(active);video.muted=muted;video.defaultMuted=true;
      video.autoplay=true;video.loop=true;video.playsInline=true;video.preload='metadata';
      video.setAttribute('muted','');video.setAttribute('playsinline','');video.setAttribute('aria-hidden','true');video.tabIndex=-1;
      video.poster=`assets/video/${slides[active].file}-poster.jpg`;
      video.src=`assets/video/${slides[active].file}-${window.innerWidth<=700 ? 1280 : 1920}.mp4`;
      player.append(video);
    }
    video.muted=muted;
    if(paused || document.hidden || dialogOpen()) {video.pause();return;}
    video.play().catch(()=>{
      if(player.firstElementChild!==video || paused || document.hidden || dialogOpen() || reducedMotion.matches) return;
      if(!muted && !video.paused) return;
      if(!muted){video.muted=true;muteButton.textContent='Enable sound';muteButton.setAttribute('aria-label','Enable sound for featured film');muteButton.setAttribute('aria-pressed','false');video.play().catch(()=>{});}
    });
  };
  const stopTimer = () => {
    if (timer !== undefined) { clearTimeout(timer); timer = undefined; remaining = Math.max(0,remaining - (performance.now()-started)); }
  };
  const sync = () => {
    stopTimer(); syncVideo();
    pauseButton.hidden = reducedMotion.matches; muteButton.hidden = reducedMotion.matches;
    hero.dataset.rotation = suspended() ? 'paused' : 'playing';
    if (!suspended()) {
      started = performance.now();
      timer = setTimeout(() => {timer = undefined; selectSlide((active+1)%slides.length);},remaining);
    }
  };
  const selectSlide = index => {
    stopTimer();active = (index+slides.length)%slides.length;remaining = Math.max(interval,slides[active].duration*1000);
    const slide = slides[active];
    poster.src = `assets/video/${slide.file}-poster.jpg`;
    document.querySelector('.featured-title').textContent = slide.title;
    document.querySelector('.hero-note').textContent = `Now showing: ${slide.title}`;
    if (watch) {watch.href = `https://youtu.be/${slide.id}`;watch.dataset.film = slide.id;watch.dataset.title = slide.title;watch.setAttribute('aria-label',`Watch the film: ${slide.title}`); }
    indicators.forEach((button,i) => button.setAttribute('aria-pressed',String(i === active)));
    sync();
  };
  indicators.forEach(button => button.addEventListener('click',() => selectSlide(Number(button.dataset.slide))));
  document.querySelector('.billboard-prev').addEventListener('click',() => selectSlide(active-1));
  document.querySelector('.billboard-next').addEventListener('click',() => selectSlide(active+1));
  pauseButton.addEventListener('click',() => {
    paused = !paused;pauseButton.textContent = paused ? 'Play' : 'Pause';
    pauseButton.setAttribute('aria-label',paused ? 'Play featured films' : 'Pause featured films');pauseButton.setAttribute('aria-pressed',String(paused));sync();
  });
  muteButton.addEventListener('click',() => {
    muted = !muted && player.querySelector('video')?.muted === false;
    try {sessionStorage.setItem('sfg-sound',muted ? 'off' : 'on');} catch {}
    muteButton.textContent = muted ? 'Sound off' : 'Sound on';
    muteButton.setAttribute('aria-label',muted ? 'Sound off. Turn sound on' : 'Sound on. Turn sound off');muteButton.setAttribute('aria-pressed',String(!muted));syncVideo();
  });
  hero.addEventListener('mouseenter',() => {hovered = true;sync();});
  hero.addEventListener('mouseleave',() => {hovered = false;sync();});
  hero.addEventListener('focusin',() => {focused = true;sync();});
  hero.addEventListener('focusout',event => {focused = hero.contains(event.relatedTarget);sync();});
  document.addEventListener('visibilitychange',sync);
  reducedMotion.addEventListener?.('change',() => {remaining=Math.max(interval,slides[active].duration*1000);sync();});
  let touchStart;
  hero.addEventListener('touchstart',event => {touchStart={x:event.touches[0].clientX,y:event.touches[0].clientY};},{passive:true});
  hero.addEventListener('touchend',event => {
    if (!touchStart) return;
    const dx=event.changedTouches[0].clientX-touchStart.x,dy=event.changedTouches[0].clientY-touchStart.y;
    if (Math.abs(dx)>60 && Math.abs(dx)>Math.abs(dy)*1.5) selectSlide(active+(dx<0 ? 1 : -1));
    touchStart=undefined;
  },{passive:true});
  muteButton.textContent=muted ? 'Sound off' : 'Sound on';
  muteButton.setAttribute('aria-label',muted ? 'Sound off. Turn sound on' : 'Sound on. Turn sound off');
  muteButton.setAttribute('aria-pressed',String(!muted));
  selectSlide(0);
  const filmDialog = document.querySelector('.film-dialog');
  let filmLink;
  const filmLinks = document.querySelectorAll('[data-film]');
  if (typeof filmDialog.showModal === 'function') {
    filmLinks.forEach(link => link.addEventListener('click',event => {
      filmLink = link;
      filmDialog.querySelector('#film-title').textContent = link.dataset.title;
      filmDialog.querySelector('.film-external').href = link.href;
      event.preventDefault();const iframe = document.createElement('iframe');
      iframe.src = `https://www.youtube-nocookie.com/embed/${link.dataset.film}?autoplay=1&rel=0`;
      iframe.title = link.dataset.title;iframe.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';iframe.setAttribute('allowfullscreen','');
      filmDialog.querySelector('.film-player').replaceChildren(iframe);filmDialog.showModal();document.body.classList.add('dialog-open');sync();filmDialog.querySelector('.film-close').focus();
    }));
    filmDialog.querySelector('.film-close').addEventListener('click',() => filmDialog.close());
    filmDialog.addEventListener('close',() => {filmDialog.querySelector('.film-player').replaceChildren();document.body.classList.remove('dialog-open');filmLink.focus({preventScroll:true});sync();});
  }
  const filmTrack = document.querySelector('.film-track');
  const workButtons = [...document.querySelectorAll('[data-work-scroll]')];
  const updateWorkControls = () => workButtons.forEach(button => {
    button.disabled = Number(button.dataset.workScroll)<0 ? filmTrack.scrollLeft<=3 : filmTrack.scrollLeft>=filmTrack.scrollWidth-filmTrack.clientWidth-3;
  });
  workButtons.forEach(button => button.addEventListener('click',() => filmTrack.scrollBy({left:Number(button.dataset.workScroll)*(filmTrack.firstElementChild.getBoundingClientRect().width+24),behavior:scrollStyle()})));
  filmTrack.addEventListener('scroll',updateWorkControls,{passive:true});
  window.addEventListener('resize',updateWorkControls);
  document.fonts?.ready.then(updateWorkControls);
  updateWorkControls();
  filmTrack.addEventListener('keydown',event => {
    if(event.target !== filmTrack || event.altKey || event.ctrlKey || event.metaKey || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();filmTrack.scrollBy({left:(event.key === 'ArrowRight' ? 1 : -1)*filmTrack.clientWidth,behavior:scrollStyle()});
  });
  if (!canDialog) return;
  let trigger;
  document.querySelectorAll('[data-note]').forEach(link => link.addEventListener('click', event => {
    const source = document.getElementById(link.dataset.note);
    if (!source) return;
    event.preventDefault();
    const content = document.getElementById('dialog-content');
    content.replaceChildren(...[...source.children].map(child => child.cloneNode(true)));
    content.querySelector('h2').id = 'dialog-title';
    document.getElementById('dialog-kicker').textContent = source.dataset.kicker;
    trigger = link;
    dialog.showModal();sync();
    document.body.classList.add('dialog-open');
    dialog.querySelector('.dialog-close').focus();
    dialog.scrollTop = 0;
  }));
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('dialog-open');
    trigger?.focus({preventScroll: true});sync();
  });
  dialog.querySelector('a[href="#contact"]').addEventListener('click', () => dialog.close());
})();
