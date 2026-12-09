
(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Student image fade
  const students = [...document.querySelectorAll(".student-slide")];
  let studentIndex = Math.max(
    0,
    students.findIndex(student => student.classList.contains("is-active"))
  );

  if (students.length > 1) {
    const showStudent = index => {
      studentIndex = (index + 1) % students.length;

      students.forEach((student, i) => {
        const active = i === studentIndex;

        student.classList.toggle("is-active", active);
        student.setAttribute("aria-hidden", String(!active));
      });
    };

    let studentTimer = null;

    const startStudentSlider = () => {
      clearInterval(studentTimer);

      if (reducedMotion.matches) return;

      studentTimer = setInterval(() => {
        if (!document.hidden) {
          showStudent(studentIndex);
        }
      }, 3000);
    };

    startStudentSlider();

    reducedMotion.addEventListener("change", startStudentSlider);

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) clearInterval(studentTimer);
      else startStudentSlider();
    });
  }

  // Recognition carousel
  const carousel = document.querySelector("#recognitionCarousel");
  const dotsContainer = document.querySelector(".recognition-dots");

  if (!carousel || !dotsContainer) return;

  const track = carousel.querySelector(".recognition-track");

  if (!track) return;

  const slides = [...track.querySelectorAll(".recognition-slide")];

  if (slides.length !== 3) return;

  const longList = slides[1].querySelector(".recognition-long-list");
  const longCards = longList
    ? [...longList.querySelectorAll(".recognition-long-row")]
    : [];

  const isMobile = () => window.innerWidth <= 575;

  let index = 0;
  let timer = null;
  let dots = [];
  let previousMobileState = isMobile();

  const getSlideCount = () => isMobile() ? 4 : 3;

  function createDots() {
    const count = getSlideCount();
    const fragment = document.createDocumentFragment();

    dotsContainer.innerHTML = "";

    for (let i = 0; i < count; i++) {
      const dot = document.createElement("button");

      dot.type = "button";
      dot.setAttribute("aria-label", `Show recognition slide ${i + 1}`);
      dot.setAttribute("aria-pressed", "false");

      dot.addEventListener("click", () => {
        showSlide(i);
        startAutoplay();
      });

      fragment.appendChild(dot);
    }

    dotsContainer.appendChild(fragment);
    dots = [...dotsContainer.querySelectorAll("button")];
  }

  function showInnerCard(i) {
    if (!longList || !longCards[i]) return;

    const card = longCards[i];

    const left =
      card.offsetLeft - longList.offsetLeft;

    longList.scrollTo({
      left,
      behavior: reducedMotion.matches ? "auto" : "smooth"
    });
  }

  function showSlide(i) {
    const mobile = isMobile();
    const count = getSlideCount();

    index = (i + count) % count;

    if (mobile) {
      const position = index === 0 ? 0 : index === 3 ? 2 : 1;

      track.style.transform = `translateX(-${position * 100}%)`;

      if (index === 1 || index === 2) {
        showInnerCard(index - 1);
      }

      slides.forEach((slide, n) => {
        const active =
          index === 0 ? n === 0 :
          index === 3 ? n === 2 :
          n === 1;

        slide.setAttribute("aria-hidden", String(!active));
      });

    } else {
      track.style.transform = `translateX(-${index * 100}%)`;

      slides.forEach((slide, n) => {
        slide.setAttribute("aria-hidden", String(n !== index));
      });
    }

    dots.forEach((dot, n) => {
      const active = n === index;

      dot.classList.toggle("is-active", active);
      dot.setAttribute("aria-pressed", String(active));
    });
  }

  function startAutoplay() {
    clearInterval(timer);

    if (reducedMotion.matches || document.hidden) return;

    timer = setInterval(() => {
      if (
        !carousel.matches(":hover") &&
        !carousel.matches(":focus-within") &&
        carousel.getClientRects().length
      ) {
        showSlide(index + 1);
      }
    }, isMobile() ? 3000 : 2000);
  }

  function handleResize() {
    const currentMobileState = isMobile();

    if (previousMobileState !== currentMobileState) {
      previousMobileState = currentMobileState;
      index = 0;

      createDots();
      showSlide(0);
    }

    startAutoplay();
  }

  carousel.addEventListener("mouseenter", () => clearInterval(timer));
  carousel.addEventListener("mouseleave", startAutoplay);

  carousel.addEventListener("focusin", () => clearInterval(timer));
  carousel.addEventListener("focusout", startAutoplay);

  document.addEventListener("visibilitychange", startAutoplay);

  reducedMotion.addEventListener("change", startAutoplay);

  window.addEventListener("resize", handleResize, { passive: true });

  createDots();
  showSlide(0);
  startAutoplay();
})();


//gallery section

(() => {
  const carousel = document.querySelector("#facilitiesCarousel");
  const section = document.querySelector(".facilities-section");

  if (!carousel || !section) return;

  const stage = carousel.querySelector(".facilities-stage");
  const cards = [...stage.querySelectorAll(".facility-card")];

  const prevBtn = carousel.querySelector(".facilities-prev");
  const nextBtn = carousel.querySelector(".facilities-next");

  const lightbox = section.querySelector("#facilityLightbox");
  const image = lightbox?.querySelector("#facilityLightboxImage");
  const title = lightbox?.querySelector("#facilityPopupTitle");
  const category = lightbox?.querySelector("#facilityPopupCategory");
  const description = lightbox?.querySelector("#facilityPopupDescription");
  const count = lightbox?.querySelector("#facilityPopupCount");
  const closeBtn = lightbox?.querySelector(".facility-lightbox-close");
  const modalPrev = lightbox?.querySelector(".facility-modal-prev");
  const modalNext = lightbox?.querySelector(".facility-modal-next");

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mobileMQ = window.matchMedia("(max-width: 575px)");

  if (!stage || cards.length < 2) return;

  const N = cards.length;
  const SPEED = 0.45;
  const SLOTS = [
    { x: -40, h: 420, a: -17, z: 1 },
    { x: 5, h: 550, a: 40, z: 2 },
    { x: 28.5, h: 455, a: 20, z: 3 },
    { x: 50, h: 430, a: 0, z: 4 },
    { x: 71.5, h: 455, a: -20, z: 3 },
    { x: 95, h: 550, a: -40, z: 2 },
    { x: 140, h: 420, a: 17, z: 1 }
  ];

  let pos = 0;
  let raf = null;
  let last = null;
  let anim = null;
  let timer = null;
  let resumeTimer = null;
  let previousOverflow = "";
  let modalIndex = 0;

  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  const clearInline = () => {
    cards.forEach(card => {
      card.classList.remove("is-hidden");
      card.style.removeProperty("--x");
      card.style.removeProperty("--h");
      card.style.removeProperty("--angle");
      card.style.removeProperty("z-index");
      card.style.removeProperty("transition");
    });
  };

  const render = () => {
    cards.forEach((card, i) => {
      const p = (((i - pos) % N) + N) % N;

      if (p > 6) {
        card.classList.add("is-hidden");
        return;
      }

      card.classList.remove("is-hidden");

      const lo = Math.floor(p);
      const hi = Math.min(lo + 1, 6);
      const t = p - lo;
      const a = SLOTS[lo];
      const b = SLOTS[hi];

      card.style.transition = "box-shadow .4s ease";
      card.style.setProperty("--x", lerp(a.x, b.x, t) + "%");
      card.style.setProperty("--h", lerp(a.h, b.h, t) + "px");
      card.style.setProperty("--angle", lerp(a.a, b.a, t) + "deg");
      card.style.zIndex = Math.round(lerp(a.z, b.z, t));
    });
  };

  const update = () => {
    if (mobileMQ.matches) {
      clearInline();
      return;
    }

    render();
  };

  const mobileMove = direction => {
    const step = cards[0].offsetWidth + 8;
    const max = stage.scrollWidth - stage.clientWidth;

    if (direction > 0 && stage.scrollLeft >= max - 5) {
      stage.scrollTo({ left: 0, behavior: "smooth" });
    } else if (direction < 0 && stage.scrollLeft <= 5) {
      stage.scrollTo({ left: max, behavior: "smooth" });
    } else {
      stage.scrollBy({ left: direction * step, behavior: "smooth" });
    }
  };

  const tick = ts => {
    if (last === null) last = ts;

    const dt = Math.min((ts - last) / 1000, 0.1);
    last = ts;

    if (anim) {
      const t = Math.min(1, (ts - anim.start) / anim.duration);
      pos = lerp(anim.from, anim.to, ease(t));
      if (t >= 1) anim = null;
    } else {
      pos += SPEED * dt;
    }

    render();
    raf = requestAnimationFrame(tick);
  };

  const pause = () => {
    clearInterval(timer);
    timer = null;

    if (raf) cancelAnimationFrame(raf);
    raf = null;
    last = null;
  };

  const start = () => {
    pause();

    if (
      document.hidden ||
      reducedMotion.matches ||
      lightbox?.classList.contains("active")
    ) return;

    if (mobileMQ.matches) {
      timer = setInterval(() => mobileMove(1), 2500);
      return;
    }

    raf = requestAnimationFrame(tick);
  };

  const move = direction => {
    if (mobileMQ.matches) {
      mobileMove(direction);
      start();
      return;
    }

    pause();

    anim = {
      from: pos,
      to: pos + direction,
      start: performance.now(),
      duration: 700
    };

    if (reducedMotion.matches) {
      pos = anim.to;
      anim = null;
      render();
      return;
    }

    start();
  };

  const updateModal = card => {
    if (!card || !image) return;

    const img = card.querySelector("img");
    const caption = card.querySelector("figcaption");

    if (!img || !caption) return;

    modalIndex = cards.indexOf(card);

    image.src = img.currentSrc || img.src;
    image.alt = img.alt || caption.textContent.trim();

    if (title) title.textContent = caption.textContent.trim();
    if (category) category.textContent = card.dataset.category || "CAMPUS FACILITY";
    if (description) description.textContent = card.dataset.description || "";
    if (count) {
      count.textContent =
        `${String(modalIndex + 1).padStart(2, "0")} / ${String(cards.length).padStart(2, "0")}`;
    }
  };

  const open = card => {
    if (!lightbox || !card) return;

    updateModal(card);

    previousOverflow = document.body.style.overflow;

    lightbox.classList.add("active");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";

    pause();

    closeBtn?.focus();
  };

  const modalMove = direction => {
    modalIndex = (modalIndex + direction + cards.length) % cards.length;
    updateModal(cards[modalIndex]);
  };

  const close = () => {
    if (!lightbox?.classList.contains("active")) return;

    lightbox.classList.remove("active");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = previousOverflow;

    start();
  };

  prevBtn?.addEventListener("click", () => move(-1));
  nextBtn?.addEventListener("click", () => move(1));

  stage.addEventListener("touchstart", () => {
    clearTimeout(resumeTimer);
    pause();
  }, { passive: true });

  const resumeAfterTouch = () => {
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(start, 3000);
  };

  stage.addEventListener("touchend", resumeAfterTouch, { passive: true });
  stage.addEventListener("touchcancel", resumeAfterTouch, { passive: true });

  stage.addEventListener("click", event => {
    const card = event.target.closest(".facility-card");

    if (card && stage.contains(card) && !card.classList.contains("is-hidden")) {
      open(card);
    }
  });

  modalPrev?.addEventListener("click", () => modalMove(-1));
  modalNext?.addEventListener("click", () => modalMove(1));
  closeBtn?.addEventListener("click", close);

  lightbox?.addEventListener("click", event => {
    if (event.target === lightbox) close();
  });

  document.addEventListener("keydown", event => {
    if (!lightbox?.classList.contains("active")) return;

    if (event.key === "Escape") close();
    if (event.key === "ArrowLeft") modalMove(-1);
    if (event.key === "ArrowRight") modalMove(1);
  });

  document.addEventListener("visibilitychange", start);
  reducedMotion.addEventListener("change", start);

  mobileMQ.addEventListener("change", () => {
    stage.scrollLeft = 0;
    update();
    start();
  });

  update();
  start();
})();

// videos section


(() => {
  const orbit=document.querySelector("#storiesOrbit");
  const marquee=document.querySelector("#storiesMarquee");
  const modal=document.querySelector("#storyModal");
  const playerBox=document.querySelector("#storyModalPlayer");
  if(!orbit||!marquee||!modal||!playerBox)return;

  const topStories=[
    {title:"Walkthrough Marik Labs",id:"T2zYEz2om-Q"},
    
    {title:"Brand Film ",id:"EjJlNHOXIXk"},
    {title:"World Health Summit Regional Meeting 2025 ",id:"BNAbDpv-BIU"},
    
    {title:"Petr Fiala's Visit to NIMS University ",id:"WYsxFymT-2s"},
    {title:"NIMS University FPV Campus Tour ",id:"vjZlcB_w2-Q"}
  ];

  const bottomStories=[
    {title:"USP",id:"y3y4T-xdFBA"},
    {title:"AI ML Advertisement",id:"xgq50_i9k7c"},
    {title:"Student Story 1",id:"gd4OBNkfU3o"},
    {title:"Student Story 2",id:"cqEIpuYNv7c"},
    {title:"Student Story 3",id:"vAHY7T9uGWU"},
    {title:"Testimonial ",id:"eZ-GRDRQ-0Q"},
    {title:"Testimonial 2",id:"RFWfcduoPSc"},
    {title:"Global HR Industry Summit",id:"zbTpDJ9KehA"},
    {title:"Marik Visit Testimonial",id:"mj0b_P6dXG8"},
    {title:"Placement Day Celebration",id:"WezAB606iWI"},
    {title:"Brand Video",id:"z_bOyIGb-Sw"},
    {title:"Hostel Facilities",id:"S-eyw3BJNUA"}
  ];

  const AUTOPLAY_INDEX=0;
  let current=0,startX=0,animating=false;
  let inView=false,userInteracted=false;
  const cards=[];

  const embed=(id,inline,muted)=>
    `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`+
    (inline?`&enablejsapi=1&playsinline=1&mute=${muted?1:0}`:"");

  const isActive=()=>inView&&!document.hidden&&!modal.classList.contains("is-open");

  function yt(iframe,func){
    try{
      iframe.contentWindow.postMessage(JSON.stringify({event:"command",func,args:[]}),"*");
    }catch(e){}
  }

  function syncAudio(iframe){
    if(!iframe)return;
    const run=()=>{
      if(!iframe.isConnected)return;
      if(isActive()){
        yt(iframe,"playVideo");
        yt(iframe,userInteracted?"unMute":"mute");
      }else{
        yt(iframe,"pauseVideo");
        yt(iframe,"mute");
      }
    };
    run();
    setTimeout(run,600);
    setTimeout(run,1500);
  }

  const inlineFrame=()=>orbit.querySelector(".is-playing iframe");

  function setThumbnail(img,id){
    const qualities=["maxresdefault","sddefault","hqdefault"];
    let quality=0;
    img.onerror=()=>{
      quality++;
      if(quality<qualities.length)img.src=`https://img.youtube.com/vi/${id}/${qualities[quality]}.jpg`;
    };
    img.src=`https://img.youtube.com/vi/${id}/${qualities[quality]}.jpg`;
  }

  function createPlayer(story,opts={}){
    const iframe=document.createElement("iframe");
    iframe.src=embed(story.id,opts.inline,opts.muted);
    iframe.title=story.title;
    iframe.allow="autoplay; encrypted-media; picture-in-picture; fullscreen";
    iframe.allowFullscreen=true;
    if(opts.inline)iframe.addEventListener("load",()=>syncAudio(iframe));
    return iframe;
  }

  function openPopup(story){
    const f=inlineFrame();
    if(f){yt(f,"pauseVideo");yt(f,"mute");}
    playerBox.replaceChildren(createPlayer(story));
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden","false");
    document.body.classList.add("story-modal-open");
    modal.querySelector(".story-modal-close")?.focus();
  }

  function closePopup(){
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden","true");
    document.body.classList.remove("story-modal-open");
    playerBox.replaceChildren();
    syncAudio(inlineFrame());
  }

  function updateCard(card,index,offset,animate=true){
    const story=topStories[(index+topStories.length)%topStories.length];
    card.dataset.story=(index+topStories.length)%topStories.length;
    card.dataset.position=offset===0?"center":offset<0?"left":"right";
    card.style.setProperty("--offset",`${offset}%`);
    card.style.zIndex=offset===0?3:1;
    card.style.transition=animate?"transform .9s cubic-bezier(.22,.61,.36,1)":"none";

    if(card.dataset.id!==story.id){
      card.dataset.id=story.id;
      const img=card.querySelector("img");
      setThumbnail(img,story.id);
      img.alt=story.title;
    }
  }

  function restoreCard(card){
    if(!card.classList.contains("is-playing")&&card.querySelector("img"))return;
    card.classList.remove("is-playing");
    const img=document.createElement("img");
    const play=document.createElement("button");
    play.type="button";
    play.className="story-play-icon";
    play.setAttribute("aria-label","Play video");
    card.replaceChildren(img,play);
    delete card.dataset.id;
  }

  function playInline(card){
    const story=topStories[Number(card.dataset.story)];
    card.classList.add("is-playing");
    card.replaceChildren(createPlayer(story,{inline:true,muted:!userInteracted}));
  }

  function maybeAutoplay(){
    if(!isActive()||orbit.querySelector(".is-playing"))return;
    const center=cards.find(c=>c.dataset.position==="center");
    if(center&&Number(center.dataset.story)===AUTOPLAY_INDEX)playInline(center);
  }

  function makeCard(){
    const card=document.createElement("div");
    card.className="story-orbit-card";
    const img=document.createElement("img");
    const play=document.createElement("button");
    play.type="button";
    play.className="story-play-icon";
    play.setAttribute("aria-label","Play video");
    card.append(img,play);
    orbit.appendChild(card);

    card.addEventListener("click",()=>{
      if(card.classList.contains("is-playing")||animating)return;
      if(card.dataset.position==="center")playInline(card);
      else{
        current=Number(card.dataset.story);
        resetCards();
      }
    });
    return card;
  }

  function renderInitial(){
    for(let i=0;i<3;i++)cards.push(makeCard());
    cards.forEach((card,i)=>updateCard(card,current+i-1,(i-1)*110,false));
  }

  function resetCards(){
    cards.forEach(restoreCard);
    cards.forEach((card,i)=>updateCard(card,current+i-1,(i-1)*110,false));
    maybeAutoplay();
  }

  function nextSlide(){
    if(animating||modal.classList.contains("is-open"))return;
    cards.forEach(restoreCard);
    animating=true;

    cards.forEach(card=>{
      card.style.transition="transform .9s cubic-bezier(.22,.61,.36,1)";
    });

    requestAnimationFrame(()=>{
      cards.forEach((card,i)=>{
        card.style.setProperty("--offset",`${[-220,-110,0][i]}%`);
      });
    });

    setTimeout(()=>{
      current=(current+1)%topStories.length;

      const first=cards.shift();
      cards.push(first);

      updateCard(cards[0],current-1,-110,false);
      updateCard(cards[1],current,0,false);
      updateCard(cards[2],current+1,110,false);

      cards.forEach(card=>card.style.transition="none");

      requestAnimationFrame(()=>{
        requestAnimationFrame(()=>{
          cards.forEach(card=>{
            card.style.transition="transform .9s cubic-bezier(.22,.61,.36,1)";
          });
          animating=false;
          maybeAutoplay();
        });
      });
    },950);
  }

  document.querySelector(".stories-next")?.addEventListener("click",nextSlide);

  document.querySelector(".stories-prev")?.addEventListener("click",()=>{
    if(animating)return;
    current=(current-1+topStories.length)%topStories.length;
    resetCards();
  });

  function renderMarquee(){
    marquee.replaceChildren();

    [...bottomStories,...bottomStories].forEach((story,index)=>{
      const card=document.createElement("button");
      card.type="button";
      card.className="story-marquee-card";
      card.setAttribute("aria-label",`Play ${story.title}`);

      if(index>=bottomStories.length){
        card.setAttribute("aria-hidden","true");
        card.tabIndex=-1;
      }

      const img=document.createElement("img");
      img.alt=index<bottomStories.length?story.title:"";
      img.loading="lazy";
      if(!story.id.startsWith("VIDEO_ID_"))setThumbnail(img,story.id);

      const play=document.createElement("span");
      play.className="story-play-icon";
      card.append(img,play);
      card.addEventListener("click",()=>openPopup(story));
      marquee.appendChild(card);
    });
  }

  modal.querySelectorAll("[data-close-story]").forEach(btn=>btn.addEventListener("click",closePopup));

  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&modal.classList.contains("is-open"))closePopup();
  });

  orbit.addEventListener("touchstart",e=>{
    startX=e.changedTouches[0].clientX;
  },{passive:true});

  orbit.addEventListener("touchend",e=>{
    const delta=e.changedTouches[0].clientX-startX;
    if(Math.abs(delta)>45&&!animating){
      current=(current+(delta<0?1:-1)+topStories.length)%topStories.length;
      resetCards();
    }
  },{passive:true});

  new IntersectionObserver(entries=>{
    inView=entries[0].isIntersecting;
    const f=inlineFrame();
    if(f)syncAudio(f);
    else if(inView)maybeAutoplay();
  },{threshold:0.5}).observe(orbit);

  document.addEventListener("visibilitychange",()=>{
    const f=inlineFrame();
    if(f)syncAudio(f);
    else maybeAutoplay();
  });

  ["pointerdown","keydown","touchstart"].forEach(evt=>{
    document.addEventListener(evt,function once(){
      userInteracted=true;
      syncAudio(inlineFrame());
      ["pointerdown","keydown","touchstart"].forEach(e=>document.removeEventListener(e,once,true));
    },true);
  });

  renderInitial();
  renderMarquee();
})();

// leadership

(() => {
  const viewport = document.querySelector("#leadersViewport");
  const track = document.querySelector("#leadersTrack");
  if (!viewport || !track) return;

  const prev = document.querySelector("#leadersPrev");
  const next = document.querySelector("#leadersNext");
  const modal = document.querySelector("#leaderModal");
  const player = document.querySelector("#leaderModalPlayer");
  const close = modal?.querySelector(".leader-modal-close");
  const backdrop = modal?.querySelector(".leader-modal-backdrop");
  const cards = [...track.querySelectorAll(".leader-card")];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (!cards.length) return;

  let index = 0, timer = null, hovered = false, resizeTimer;

  const visibleCount = () => window.innerWidth <= 480 ? 1 : window.innerWidth <= 767 ? 2 : 3;
  const maxIndex = () => Math.max(0, cards.length - visibleCount());

  function update() {
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const width = cards[0].getBoundingClientRect().width;
    index = Math.min(index, maxIndex());
    track.style.transform = `translateX(-${index * (width + gap)}px)`;
  }

  function move(direction) {
    const max = maxIndex();
    index = direction > 0
      ? index >= max ? 0 : Math.min(index + visibleCount(), max)
      : index <= 0 ? max : Math.max(0, index - visibleCount());
    update();
    start();
  }

  function pause() {
    clearInterval(timer);
    timer = null;
  }

  function start() {
    pause();
    if (hovered || document.hidden || reducedMotion.matches || modal?.classList.contains("is-open")) return;
    timer = setInterval(() => move(1), 4000);
  }

  function openVideo(url) {
    if (!url || !modal || !player) return;

    const iframe = document.createElement("iframe");
    iframe.src = url;
    iframe.title = "Industry leader video";
    iframe.allow = "autoplay; encrypted-media; picture-in-picture";
    iframe.allowFullscreen = true;

    player.replaceChildren(iframe);
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("leader-modal-open");
    pause();
    close?.focus();
  }

  function closeVideo() {
    if (!modal?.classList.contains("is-open")) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    player?.replaceChildren();
    document.body.classList.remove("leader-modal-open");
    start();
  }

  next?.addEventListener("click", () => move(1));
  prev?.addEventListener("click", () => move(-1));

  viewport.addEventListener("mouseenter", () => {
    hovered = true;
    pause();
  });

  viewport.addEventListener("mouseleave", () => {
    hovered = false;
    start();
  });

  track.addEventListener("click", event => {
    const button = event.target.closest(".leader-play");
    if (button && track.contains(button)) openVideo(button.dataset.video);
  });

  close?.addEventListener("click", closeVideo);
  backdrop?.addEventListener("click", closeVideo);

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeVideo();
  });

  document.addEventListener("visibilitychange", start);
  reducedMotion.addEventListener("change", start);

  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(update, 150);
  }, { passive: true });

  update();
  start();
})();

// placement path internships

(() => {
  const viewport = document.querySelector("#placementPathViewport");
  const track = document.querySelector("#placementPathTrack");
  const prev = document.querySelector("#placementPathPrev");
  const next = document.querySelector("#placementPathNext");

  if (!viewport || !track || !prev || !next) return;

  const cards = [...track.querySelectorAll(".placement-path-card")];

if (!cards.length) return;

cards.forEach((card, index) => {
  card.setAttribute("role", "group");
  card.setAttribute("aria-roledescription", "slide");
  card.setAttribute(
    "aria-label",
    `Slide ${index + 1} of ${cards.length}`
  );
});

if (cards.length < 2) return;

  let index = 0;
  let timer = null;
  let hovering = false;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function visibleCount() {
    return window.innerWidth <= 767 ? 1 : 2;
  }

  function maxIndex() {
    return Math.max(0, cards.length - visibleCount());
  }

  function updateSlider() {
    const gap = parseFloat(getComputedStyle(track).gap) || 0;
    const cardWidth = cards[0].getBoundingClientRect().width;
    const step = cardWidth + gap;

    index = Math.min(index, maxIndex());

    track.style.transform = `translateX(-${index * step}px)`;

    prev.disabled = index === 0;
    next.disabled = index >= maxIndex();
  }

  function advance() {
    const step = visibleCount();
    index = index >= maxIndex() ? 0 : Math.min(index + step, maxIndex());
    updateSlider();
  }

  function startAutoSlide() {
  clearInterval(timer);
  timer = null;

  if (reducedMotion.matches || document.hidden || hovering) return;

  timer = setInterval(advance, 3000);
}

reducedMotion.addEventListener("change", startAutoSlide);

  next.addEventListener("click", () => {
    index = index >= maxIndex()
      ? 0
      : Math.min(index + visibleCount(), maxIndex());

    updateSlider();
    startAutoSlide();
  });

  prev.addEventListener("click", () => {
    index = index <= 0
      ? maxIndex()
      : Math.max(index - visibleCount(), 0);

    updateSlider();
    startAutoSlide();
  });

  viewport.addEventListener("mouseenter", () => {
    hovering = true;
  });

  viewport.addEventListener("mouseleave", () => {
    hovering = false;
  });

  viewport.addEventListener("touchstart", () => {
    hovering = true;
  }, { passive: true });

  viewport.addEventListener("touchend", () => {
    hovering = false;
  }, { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      clearInterval(timer);
    } else {
      startAutoSlide();
    }
  });

  window.addEventListener("resize", updateSlider);

  updateSlider();
  startAutoSlide();
})();

// faculty section


(() => {
  function initFaculty() {
    const section = document.querySelector(".faculty-section");
    if (!section) return;

    const row = section.querySelector(".faculty-row");
    const modal = document.querySelector("#facultyModal");
    const modalBody = document.querySelector("#facultyModalBody");

    const prevBtn = section.querySelector(".faculty-prev");
    const nextBtn = section.querySelector(".faculty-next");

    const modalPrev = modal?.querySelector(".faculty-modal-prev");
    const modalNext = modal?.querySelector(".faculty-modal-next");
    const modalCounter = modal?.querySelector(".faculty-modal-counter");

    if (!row || !prevBtn || !nextBtn) return;

    const cards = [...row.querySelectorAll(".faculty-col")];

    const profiles = [
      ...document.querySelectorAll(
        ".faculty-profile-data .faculty-profile"
      )
    ];

    if (!cards.length || !profiles.length) return;

    const mobile = window.matchMedia("(max-width: 575px)");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const positionClasses = [
      "faculty-pos-1",
      "faculty-pos-2",
      "faculty-pos-3",
      "faculty-pos-4",
      "faculty-pos-5"
    ];

    let currentIndex = 0;
    let currentProfileIndex = 0;
    let sliderTimer = null;
    let isHovered = false;
    let isInViewport = false;

    const getVisibleCount = () => mobile.matches ? 1 : 5;

    function renderModalProfile(direction = "next") {
      if (!modal || !modalBody) return;

      const profile = profiles[currentProfileIndex];

      if (!profile) return;

      modalBody.classList.remove(
        "profile-slide-next",
        "profile-slide-prev"
      );

      modalBody.innerHTML = profile.innerHTML;

      void modalBody.offsetWidth;

      modalBody.classList.add(
        direction === "next"
          ? "profile-slide-next"
          : "profile-slide-prev"
      );

      if (modalCounter) {
        modalCounter.textContent =
          `${currentProfileIndex + 1} / ${profiles.length}`;
      }
    }

    function openProfile(card) {
      if (!modal || !modalBody) return;

      const profileId = card.dataset.profile;
      if (!profileId) return;

      const index = profiles.findIndex(
        profile => profile.id === profileId
      );

      if (index === -1) return;

      currentProfileIndex = index;

      renderModalProfile();

      modal.classList.add("active");
      modal.setAttribute("aria-hidden", "false");

      document.body.style.overflow = "hidden";

      stopSlider();
    }

    function nextModalProfile() {
      currentProfileIndex =
        (currentProfileIndex + 1) % profiles.length;

      renderModalProfile("next");
    }

    function previousModalProfile() {
      currentProfileIndex =
        (currentProfileIndex - 1 + profiles.length) % profiles.length;

      renderModalProfile("prev");
    }

    function closeProfile() {
      if (!modal || !modalBody) return;

      modal.classList.remove("active");
      modal.setAttribute("aria-hidden", "true");

      modalBody.innerHTML = "";

      document.body.style.overflow = "";

      startSlider();
    }

    if (modal) {
      modal.querySelector(".faculty-modal-close")
        ?.addEventListener("click", closeProfile);

      modal.querySelector(".faculty-modal-overlay")
        ?.addEventListener("click", closeProfile);

      modalPrev?.addEventListener("click", previousModalProfile);
      modalNext?.addEventListener("click", nextModalProfile);

      document.addEventListener("keydown", e => {
        if (!modal.classList.contains("active")) return;

        if (e.key === "Escape") closeProfile();
        if (e.key === "ArrowRight") nextModalProfile();
        if (e.key === "ArrowLeft") previousModalProfile();
      });
    }

    section.addEventListener("click", e => {
      const card = e.target.closest(".faculty-card");

      if (card) openProfile(card);
    });

    function renderFaculty() {
      const visibleCount = getVisibleCount();

      cards.forEach((card, index) => {
        const visible =
          index >= currentIndex &&
          index < currentIndex + visibleCount;

        card.classList.toggle("is-visible", visible);

        card.classList.remove(...positionClasses);

        if (visible && !mobile.matches) {
          const position = index - currentIndex;

          if (positionClasses[position]) {
            card.classList.add(positionClasses[position]);
          }
        }
      });
    }

    function nextFaculty() {
      const visibleCount = getVisibleCount();

      currentIndex =
        currentIndex + visibleCount < cards.length
          ? currentIndex + visibleCount
          : 0;

      renderFaculty();
    }

    function previousFaculty() {
      const visibleCount = getVisibleCount();

      currentIndex =
        currentIndex >= visibleCount
          ? currentIndex - visibleCount
          : Math.floor((cards.length - 1) / visibleCount) * visibleCount;

      renderFaculty();
    }

    function stopSlider() {
      clearInterval(sliderTimer);
      sliderTimer = null;
    }

    function startSlider() {
      stopSlider();

      if (
        !isInViewport ||
        isHovered ||
        document.hidden ||
        motion.matches ||
        modal?.classList.contains("active") ||
        cards.length <= getVisibleCount()
      ) return;

      sliderTimer = setInterval(
        nextFaculty,
        mobile.matches ? 3000 : 4500
      );
    }

    cards.forEach(card => {
      card.addEventListener("mouseenter", () => {
        isHovered = true;
        stopSlider();
      });

      card.addEventListener("mouseleave", () => {
        isHovered = false;
        startSlider();
      });
    });

    nextBtn.addEventListener("click", () => {
      nextFaculty();
      startSlider();
    });

    prevBtn.addEventListener("click", () => {
      previousFaculty();
      startSlider();
    });

    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        isInViewport = entry.isIntersecting;

        if (isInViewport) {
          startSlider();
        } else {
          stopSlider();
        }
      });
    }, {
      threshold: 0.15
    });

    observer.observe(section);

    function resetSlider() {
      currentIndex = 0;
      renderFaculty();
      startSlider();
    }

    mobile.addEventListener("change", resetSlider);
    motion.addEventListener("change", startSlider);

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stopSlider();
      } else {
        startSlider();
      }
    });

    renderFaculty();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initFaculty);
  } else {
    initFaculty();
  }
})();



// success stories

document.addEventListener("DOMContentLoaded", function () {
    const slider = document.querySelector(".success-stories-grid");
    const prev = document.querySelector(".success-prev");
    const next = document.querySelector(".success-next");

    if (!slider || !prev || !next) return;

    const cards = [...slider.querySelectorAll(".success-card")];

    if (cards.length < 2) return;

    let currentIndex = 0;
    let timer = null;
    let isHovered = false;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function getVisibleCards() {
        if (window.innerWidth <= 575) return 1;
        if (window.innerWidth <= 991) return 2;
        return 3;
    }

    function showGroup(index) {
        const visible = getVisibleCards();
        const maxIndex = Math.max(0, cards.length - visible);

        currentIndex = Math.max(0, Math.min(index, maxIndex));

        const gap = parseFloat(getComputedStyle(slider).gap) || 0;
        const step = cards[0].offsetWidth + gap;

        slider.scrollTo({
            left: currentIndex * step,
            behavior: reducedMotion.matches ? "auto" : "smooth"
        });
    }

    function moveNext() {
        const visible = getVisibleCards();
        const maxIndex = Math.max(0, cards.length - visible);

        showGroup(currentIndex >= maxIndex ? 0 : Math.min(currentIndex + visible, maxIndex));
    }

    function movePrev() {
        const visible = getVisibleCards();
        const maxIndex = Math.max(0, cards.length - visible);

        showGroup(currentIndex <= 0 ? maxIndex : Math.max(0, currentIndex - visible));
    }

    function pauseAutoplay() {
        clearInterval(timer);
        timer = null;
    }

    function startAutoplay() {
    pauseAutoplay();

    if (reducedMotion.matches || isHovered || document.hidden) return;

    timer = setInterval(moveNext, 4000);
}

reducedMotion.addEventListener("change", startAutoplay);

    slider.addEventListener("mouseenter", function () {
        isHovered = true;
        pauseAutoplay();
    });

    slider.addEventListener("mouseleave", function () {
        isHovered = false;
        startAutoplay();
    });

    next.addEventListener("click", function () {
        moveNext();
        startAutoplay();
    });

    prev.addEventListener("click", function () {
        movePrev();
        startAutoplay();
    });

    document.addEventListener("visibilitychange", function () {
        if (document.hidden) {
            pauseAutoplay();
        } else {
            startAutoplay();
        }
    });

    window.addEventListener("resize", function () {
        showGroup(currentIndex);
    });

    showGroup(0);
    startAutoplay();
});


// classroom
(() => {
    const track = document.querySelector("#classroomTrack");
    if (!track) return;

    const prev = document.querySelector(".classroom-prev");
    const next = document.querySelector(".classroom-next");
    const originalSlides = [...track.children];

    if (originalSlides.length < 2) return;

    const firstClone = originalSlides[0].cloneNode(true);
    const lastClone = originalSlides[originalSlides.length - 1].cloneNode(true);

    firstClone.setAttribute("aria-hidden", "true");
    lastClone.setAttribute("aria-hidden", "true");

    track.appendChild(firstClone);
    track.insertBefore(lastClone, originalSlides[0]);

    let index = 1;
    let timer;
    let isAnimating = false;
    const interval = 4000;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function updateSlider(animate = true) {
        track.style.transition = animate ? "transform .7s cubic-bezier(.22,.61,.36,1)" : "none";
        track.style.transform = `translate3d(-${index * 100}%,0,0)`;
    }

    function moveSlide(direction) {
        if (isAnimating) return;

        isAnimating = true;
        index += direction;
        updateSlider(true);
    }

    track.addEventListener("transitionend", () => {
        if (index === originalSlides.length + 1) {
            index = 1;
            updateSlider(false);
        } else if (index === 0) {
            index = originalSlides.length;
            updateSlider(false);
        }

        isAnimating = false;
    });

    next.addEventListener("click", () => {
        moveSlide(1);
        restartAutoSlide();
    });

    prev.addEventListener("click", () => {
        moveSlide(-1);
        restartAutoSlide();
    });

    function startAutoSlide() {
    clearInterval(timer);
    timer = null;

    if (reducedMotion.matches || document.hidden) return;

    timer = setInterval(() => moveSlide(1), interval);
}

reducedMotion.addEventListener("change", startAutoSlide);

    function restartAutoSlide() {
        startAutoSlide();
    }

    const slider = document.querySelector(".classroom-slider");

    slider.addEventListener("mouseenter", () => clearInterval(timer));
    slider.addEventListener("mouseleave", startAutoSlide);

    document.addEventListener("visibilitychange", () => {
        if (document.hidden) clearInterval(timer);
        else startAutoSlide();
    });

    updateSlider(false);
    startAutoSlide();
})();

// counter
document.addEventListener("DOMContentLoaded", function () {
    const counters = document.querySelectorAll(".placement-stats .counter");
    const section = document.querySelector(".placement-stats");

    if (!section || !counters.length) return;

    let started = false;

    function animateCounter(counter) {
        const target = Number(counter.dataset.target);
        const duration = 2000;
        const startTime = performance.now();

        function updateCounter(currentTime) {
            const progress = Math.min((currentTime - startTime) / duration, 1);
            const easedProgress = 1 - Math.pow(1 - progress, 3);
            const currentValue = Math.floor(easedProgress * target);

            counter.textContent = currentValue.toLocaleString("en-IN");

            if (progress < 1) {
                requestAnimationFrame(updateCounter);
            } else {
                counter.textContent = target.toLocaleString("en-IN");
            }
        }

        requestAnimationFrame(updateCounter);
    }

    const observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting && !started) {
                started = true;

                counters.forEach(function (counter) {
                    animateCounter(counter);
                });

                observer.disconnect();
            }
        });
    }, {
        threshold: 0.3
    });

    observer.observe(section);
});

document.addEventListener("DOMContentLoaded", function () {
    const counters = document.querySelectorAll(".package-counter");
    const section = document.querySelector(".package-card")?.parentElement;

    if (!section || !counters.length) return;

    let started = false;

    function animateCounter(counter) {
        const target = Number(counter.dataset.target);
        const prefix = counter.dataset.prefix || "";
        const suffix = counter.dataset.suffix || "";
        const duration = 2000;
        const startTime = performance.now();

        function updateCounter(currentTime) {
            const progress = Math.min((currentTime - startTime) / duration, 1);
            const easedProgress = 1 - Math.pow(1 - progress, 3);
            const currentValue = (easedProgress * target).toFixed(0);

            counter.textContent = prefix + currentValue + suffix;

            if (progress < 1) {
                requestAnimationFrame(updateCounter);
            } else {
                counter.textContent = prefix + target + suffix;
            }
        }

        requestAnimationFrame(updateCounter);
    }

    const observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting && !started) {
                started = true;

                counters.forEach(function (counter) {
                    animateCounter(counter);
                });

                observer.disconnect();
            }
        });
    }, {
        threshold: 0.3
    });

    observer.observe(section);
});
document.addEventListener("DOMContentLoaded", function () {
    const counters = document.querySelectorAll(".research-counter");
    const section = document.querySelector(".research-stats-row");

    if (!section || !counters.length) return;

    let started = false;

    function animateCounter(counter) {
        const target = Number(counter.dataset.target);
        const suffix = counter.dataset.suffix || "";
        const duration = 2000;
        const startTime = performance.now();

        function updateCounter(currentTime) {
            const progress = Math.min((currentTime - startTime) / duration, 1);
            const easedProgress = 1 - Math.pow(1 - progress, 3);
            const currentValue = Math.floor(easedProgress * target);

            counter.textContent =
                currentValue.toLocaleString("en-IN") + suffix;

            if (progress < 1) {
                requestAnimationFrame(updateCounter);
            } else {
                counter.textContent =
                    target.toLocaleString("en-IN") + suffix;
            }
        }

        requestAnimationFrame(updateCounter);
    }

    const observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting && !started) {
                started = true;

                counters.forEach(function (counter) {
                    animateCounter(counter);
                });

                observer.disconnect();
            }
        });
    }, {
        threshold: 0.3
    });

    observer.observe(section);
});

// sticky bottom

(() => {
  const stickyBar = document.querySelector("#stickyAdmissionBar");
  const header = document.querySelector(".site-header");

  const hideSections = [
    ".admission-open-section",
    ".campus-showcase",
    ".nims-footer"
  ];

  if (!stickyBar || !header) return;

  let headerPassed = false;
  let shouldHide = false;
  let footerReached = false;

  function updateStickyBar() {
    const atPageBottom =
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 5;

    stickyBar.classList.toggle(
      "is-visible",
      headerPassed && !shouldHide && !footerReached && !atPageBottom
    );
  }

  const headerObserver = new IntersectionObserver(([entry]) => {
    headerPassed = !entry.isIntersecting;
    updateStickyBar();
  }, { threshold: 0 });

  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.target.matches(".nims-footer")) {
        footerReached = entry.isIntersecting;
      }

      if (entry.target.matches(".admission-open-section, .campus-showcase")) {
        entry.target.dataset.reached = entry.isIntersecting;
      }
    });

    shouldHide = hideSections.some(selector => {
      const section = document.querySelector(selector);
      return section && section.dataset.reached === "true";
    });

    updateStickyBar();
  }, { threshold: 0 });

  headerObserver.observe(header);

  hideSections.forEach(selector => {
    const section = document.querySelector(selector);
    if (section) sectionObserver.observe(section);
  });

  window.addEventListener("scroll", updateStickyBar, { passive: true });
  window.addEventListener("resize", updateStickyBar);

  updateStickyBar();
})();



/* Accessible modal focus management */

(() => {
  const modalConfigs = [
    {
      selector: "#facilityLightbox",
      dialog: ".facility-popup",
      close: ".facility-lightbox-close",
      openClass: "active",
      label: "Campus facility details"
    },
    {
      selector: "#facultyModal",
      dialog: ".faculty-modal-content",
      close: ".faculty-modal-close",
      openClass: "active",
      label: "Faculty profile"
    },
    {
      selector: "#storyModal",
      dialog: ".story-modal-dialog",
      close: ".story-modal-close",
      openClass: "is-open",
      label: "Video story"
    },
    {
      selector: "#leaderModal",
      dialog: ".leader-modal-content",
      close: ".leader-modal-close",
      openClass: "is-open",
      label: "Industry leader video"
    }
  ];

  const modals = modalConfigs
    .map(config => ({
      ...config,
      element: document.querySelector(config.selector)
    }))
    .filter(config => config.element);

  if (!modals.length) return;

  let activeModal = null;
  let previousFocus = null;

  const focusableSelector = [
    "a[href]",
    "button:not([disabled])",
    "input:not([disabled])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    "[tabindex]:not([tabindex='-1'])",
    "iframe"
  ].join(",");

  function isOpen(config) {
    return config.element.classList.contains(config.openClass);
  }

  function getFocusable(dialog) {
    return [...dialog.querySelectorAll(focusableSelector)]
      .filter(element =>
        element.getClientRects().length &&
        element.getAttribute("aria-hidden") !== "true"
      );
  }

  function syncModal() {
    const opened = modals.find(isOpen);

    if (opened === activeModal) return;

    if (activeModal) {
      activeModal.element.setAttribute("aria-hidden", "true");

      if (previousFocus?.isConnected) {
        previousFocus.focus();
      }

      activeModal = null;
      previousFocus = null;
    }

    if (!opened) return;

    activeModal = opened;
    previousFocus = document.activeElement;

    const dialog = opened.element.querySelector(opened.dialog);

    if (!dialog) return;

    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-label", opened.label);

    opened.element.setAttribute("aria-hidden", "false");

    const closeButton = dialog.querySelector(opened.close);
    const focusable = getFocusable(dialog);

    requestAnimationFrame(() => {
      (closeButton || focusable[0] || dialog).focus();
    });
  }

  document.addEventListener("keydown", event => {
    if (!activeModal) return;

    const dialog = activeModal.element.querySelector(activeModal.dialog);

    if (!dialog || event.key !== "Tab") return;

    const focusable = getFocusable(dialog);

    if (!focusable.length) {
      event.preventDefault();
      dialog.focus();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (
      !event.shiftKey &&
      document.activeElement === last
    ) {
      event.preventDefault();
      first.focus();
    }
  });

  const observer = new MutationObserver(syncModal);

  modals.forEach(config => {
    observer.observe(config.element, {
      attributes: true,
      attributeFilter: ["class"]
    });
  });

  syncModal();
})();