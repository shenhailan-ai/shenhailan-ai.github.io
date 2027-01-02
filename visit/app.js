(function(){
  // A visitor may already have tabbed to a photo before the deferred script arrived.
  var earlyPhoto = document.activeElement;
  if (!earlyPhoto || !earlyPhoto.matches("a.photo-frame[data-full]")) earlyPhoto = null;
  var earlyOffset = earlyPhoto && earlyPhoto.getBoundingClientRect().top;
  document.documentElement.classList.remove("no-js");

  var VALID = new Set(["en", "en-menu", "en-menu2", "zh-HK", "zh-HK-menu", "zh-HK-menu2", "ms", "ms-menu", "ms-menu2", "ja", "ja-menu", "ja-menu2", "ko", "ko-menu", "ko-menu2", "zh-Hans", "zh-Hans-menu", "zh-Hans-menu2"]);
  var UI = {"en": {"copied": "Address copied", "manualCopy": "Select and copy the Chinese address above", "kwCopied": "Search keyword copied", "kwManualCopy": "Select and copy the search keyword above", "closeZoom": "Close", "dialogLabel": "Enlarged photo", "zoomHint": "Enlarge photo"}, "zh-HK": {"copied": "地址已複製", "manualCopy": "請手動複製上方中文地址", "kwCopied": "搜店詞已複製", "kwManualCopy": "請手動複製上方搜店詞", "closeZoom": "關閉", "dialogLabel": "放大圖片預覽", "zoomHint": "放大圖片"}, "ms": {"copied": "Alamat disalin", "manualCopy": "Sila salin alamat Cina di atas secara manual", "kwCopied": "Kata kunci disalin", "kwManualCopy": "Sila salin kata kunci di atas secara manual", "closeZoom": "Tutup", "dialogLabel": "Foto dibesarkan", "zoomHint": "Besarkan foto"}, "ja": {"copied": "住所をコピーしました", "manualCopy": "上の中国語住所を手動でコピーしてください", "kwCopied": "検索語をコピーしました", "kwManualCopy": "上の検索語を手動でコピーしてください", "closeZoom": "閉じる", "dialogLabel": "拡大写真", "zoomHint": "写真を拡大"}, "ko": {"copied": "주소가 복사되었습니다", "manualCopy": "위의 중국어 주소를 직접 복사해 주세요", "kwCopied": "검색어가 복사되었습니다", "kwManualCopy": "위의 검색어를 직접 복사해 주세요", "closeZoom": "닫기", "dialogLabel": "확대 사진", "zoomHint": "사진 확대"}, "zh-Hans": {"copied": "地址已复制", "manualCopy": "请手动复制上方中文地址", "kwCopied": "搜店词已复制", "kwManualCopy": "请手动复制上方搜店词", "closeZoom": "关闭", "dialogLabel": "放大图片预览", "zoomHint": "放大图片"}};
  var ADDR = {"en": "虎娃砂锅菜·崇礼土菜(翠云山店)\n河北省张家口市崇礼区西湾子镇大夹道沟翠云山云瑧金陵酒店一层雪具大厅", "zh-HK": "虎娃砂锅菜·崇礼土菜(翠云山店)\n河北省张家口市崇礼区西湾子镇大夹道沟翠云山云瑧金陵酒店一层雪具大厅", "ms": "虎娃砂锅菜·崇礼土菜(翠云山店)\n河北省张家口市崇礼区西湾子镇大夹道沟翠云山云瑧金陵酒店一层雪具大厅", "ja": "虎娃砂锅菜·崇礼土菜(翠云山店)\n河北省张家口市崇礼区西湾子镇大夹道沟翠云山云瑧金陵酒店一层雪具大厅", "ko": "虎娃砂锅菜·崇礼土菜(翠云山店)\n河北省张家口市崇礼区西湾子镇大夹道沟翠云山云瑧金陵酒店一层雪具大厅", "zh-Hans": "虎娃砂锅菜·崇礼土菜(翠云山店)\n河北省张家口市崇礼区西湾子镇大夹道沟翠云山云瑧金陵酒店一层雪具大厅"};
  var KW = {"en": "虎娃 崇礼", "zh-HK": "虎娃砂鍋菜 崇禮", "ms": "虎娃 崇礼", "ja": "虎娃 崇礼", "ko": "虎娃 崇礼", "zh-Hans": "虎娃 崇礼"};

  function baseLang(h){
    return h.replace(/-menu2?$/, "") || "en";
  }
  function upgradePhotoTriggers(root){
    // Without a modal, leave the ordinary full-size links intact.
    if (!root || !lb || !lbImg || !lbClose || typeof lb.showModal !== "function") return;
    var frames = root.querySelectorAll(".photo-frame[data-full]");
    for (var i = 0; i < frames.length; i++){
      var frame = frames[i];
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "zoom-trigger";
      btn.setAttribute("data-full", frame.getAttribute("data-full"));
      btn.setAttribute("data-caption", frame.getAttribute("data-caption") || "");
      btn.setAttribute("data-huwa", frame.getAttribute("data-huwa") || "");
      btn.setAttribute("data-alt", frame.getAttribute("data-alt") || "");
      btn.setAttribute("aria-label", frame.getAttribute("data-zoom-label") || "Enlarge photo");
      while (frame.firstChild) btn.appendChild(frame.firstChild);
      frame.parentNode.replaceChild(btn, frame);
      if (frame === earlyPhoto) earlyPhoto = btn;
    }
  }

  function hydrateActive(id){
    var el = document.getElementById(id);
    if (!el) return;
    upgradePhotoTriggers(el);
  }

  var lb = document.getElementById("lightbox");
  var lbImg = document.getElementById("lb-img");
  var lbCap = document.getElementById("lb-cap");
  var lbClose = document.getElementById("lb-close");
  var lastTrigger = null;

  var preview = null;
  var pendingThumbnail = null;

  function releasePreview(){
    if (pendingThumbnail){
      pendingThumbnail.removeEventListener("load", drawThumbnail);
      pendingThumbnail = null;
    }
    if (preview){
      preview.remove();
      preview.width = 0;
      preview = null;
    }
  }
  function drawThumbnail(){
    var thumb = pendingThumbnail;
    if (!thumb || !thumb.naturalWidth || !thumb.naturalHeight) return;
    // Reuse the visible photo without making a second request, even offline.
    var surface = document.createElement("canvas");
    surface.width = thumb.naturalWidth;
    surface.height = thumb.naturalHeight;
    var context = surface.getContext("2d");
    if (!context) return;
    context.drawImage(thumb, 0, 0);
    surface.className = lbImg.className;
    surface.setAttribute("role", "img");
    surface.setAttribute("aria-label", lbImg.alt);
    lbImg.before(surface);
    preview = surface;
    lbImg.style.display = "none";
    thumb.removeEventListener("load", drawThumbnail);
    pendingThumbnail = null;
  }
  function clearPhoto(){
    releasePreview();
    lbImg.onload = lbImg.onerror = null;
    lb.removeAttribute("data-loading");
    lbImg.removeAttribute("src");
    lbImg.style.removeProperty("display");
  }

  // View the same route as the download without leaving an in-app browser.
  var routeText = {"en":["Loading route…","The image couldn’t load."],"zh-HK":["正在載入路線圖…","未能載入路線圖。"],"ms":["Memuatkan peta laluan…","Peta laluan tidak dapat dimuatkan."],"ja":["道順を読み込んでいます…","画像を読み込めませんでした。"],"ko":["약도를 불러오는 중…","약도를 불러오지 못했습니다."],"zh-Hans":["正在加载路线图…","路线图加载失败。"]};
  function routeError(message){
    // Keep the Chinese signs identical to the lift, door and storefront.
    var detail = document.getElementById("lb-detail");
    detail.textContent = message + " ";
    lbImg.alt.split(/(车库出入口|1F 电梯\/滑雪大厅|虎娃)/).forEach(function(part, i){
      if (i % 2 === 0){
        detail.appendChild(document.createTextNode(part));
        return;
      }
      var sign = document.createElement("bdi");
      sign.lang = "zh-Hans";
      sign.setAttribute("translate", "no");
      sign.textContent = part;
      detail.appendChild(sign);
    });
  }
  function prepareRoutes(){
    if (!lb || !lbImg || !lbClose || typeof lb.showModal !== "function") return;
    var page = document.getElementById(local);
    var parking = document.getElementById("parking");
    var words = routeText[local];
    if (!page || !parking || !words) return;
    var steps = page.querySelector(".steps-grid");
    var garage = parking.querySelector(".garage-route");
    function enable(row, heading, paragraphs){
      if (!row || !heading || !paragraphs.length) return;
      var button = row.querySelector("button.route-preview");
      var link = row.querySelector("a[download]");
      if (!button || !link || button.nextElementSibling !== link) return;
      var instructions = Array.prototype.map.call(paragraphs, function(p){
        return p.getAttribute("data-alt") || p.textContent.trim();
      }).join(" ");
      var title = heading.textContent.trim();
      button.setAttribute("aria-label", button.textContent + " · " + title);
      button.setAttribute("aria-haspopup", "dialog");
      button.setAttribute("aria-controls", "lightbox");
      button.setAttribute("data-full", link.getAttribute("href"));
      button.setAttribute("data-caption", title);
      button.setAttribute("data-alt", instructions);
      button.className = "route-view";
      button.disabled = false;
      button.hidden = false;
    }
    if (steps) enable(page.querySelector(".steps-grid + .route-actions"),
      steps.parentNode.querySelector("h2"), steps.querySelectorAll("[data-alt]"));
    if (garage) enable(parking.querySelector(".route-actions"), garage.querySelector("h2"),
      parking.querySelectorAll(".garage-route p, .order-note"));
  }

  function showPhoto(trigger){
    clearPhoto();
    pendingThumbnail = trigger.querySelector("img");
    if (pendingThumbnail){
      if (pendingThumbnail.complete) drawThumbnail();
      else pendingThumbnail.addEventListener("load", drawThumbnail);
    }
    if (trigger.classList.contains("route-view")){
      lb.setAttribute("data-loading", "");
      document.getElementById("lb-detail").textContent = routeText[local][0];
    }
    lbImg.onload = function(){
      if (trigger !== lastTrigger || !lbImg.complete || !lbImg.naturalWidth) return;
      releasePreview();
      if (trigger.classList.contains("route-view")){
        lb.removeAttribute("data-loading");
        document.getElementById("lb-detail").textContent = "";
      }
      lbImg.style.removeProperty("display");
    };
    lbImg.onerror = function(){
      if (trigger === lastTrigger && !lbImg.naturalWidth){
        lbImg.style.display = "none";
        if (trigger.classList.contains("route-view")){
          lb.removeAttribute("data-loading");
          routeError(routeText[local][1]);
        }
      }
    };
    lbImg.src = trigger.getAttribute("data-full");
  }
  function isLightboxOpen(){
    return !!(lb && (lb.open || lb.hasAttribute("open")));
  }
  // Some in-app browsers go to the previous document instead of cancelling
  // an open dialog. Only a real photo click can add one same-URL entry.
  var zoomEntry = null;
  function photoButtons(){
    return document.querySelectorAll("article.is-view button.zoom-trigger, article.is-view button.route-view");
  }
  function onZoomEntry(){
    return zoomEntry && location.hash === zoomEntry.hash &&
      history.state && history.state.huwaZoom === zoomEntry.index;
  }
  function rememberZoom(trig){
    if (location.protocol !== "https:" && location.protocol !== "http:") return;
    if (onZoomEntry()) return;
    var slot = Array.prototype.indexOf.call(photoButtons(), trig);
    if (slot < 0) return;
    try {
      // Preserve a menu return on reload. No page text or URL.
      var state = {huwaZoom:slot};
      if (menuVia) state.huwaVia = menuVia;
      history.pushState(state, "");
      zoomEntry = {index:slot, hash:location.hash, button:trig, y:window.scrollY, active:true};
    } catch (ignore) {
      // A restricted webview can still show the photo and use Close.
      zoomEntry = null;
    }
  }
  var photoPanelHash;
  function resumeZoom(){
    photoPanelHash = location.hash;
    // Reload and Forward restore the existing entry, without pushing one.
    var i = history.state && history.state.huwaZoom;
    if (!Number.isInteger(i) || i < 0 || isLightboxOpen()) return;
    var button = photoButtons()[i];
    if (!button) return;
    if (!onZoomEntry() || zoomEntry.button !== button){
      zoomEntry = {index:i, hash:location.hash, button:button, y:null, active:true};
    }
    zoomEntry.active = true;
    openLightbox(button);
  }
  window.addEventListener("popstate", function(){
    // Reloading the closed menu forgets the trigger. On same-panel
    // Forward, recover it from the existing entry. A route change waits
    // for syncRoute to select the right set of buttons first.
    if (!zoomEntry && location.hash === photoPanelHash){
      resumeZoom();
      return;
    }
    if (!zoomEntry || location.hash !== zoomEntry.hash) return;
    if (onZoomEntry()){
      resumeZoom();
    } else if (zoomEntry.active){
      var prior = zoomEntry;
      prior.active = false;
      closeLightbox(true);
      // Some browsers restore focus and scroll after dispatching popstate.
      setTimeout(function(){
        if (zoomEntry !== prior || prior.active || location.hash !== prior.hash ||
            isLightboxOpen() || !prior.button.isConnected) return;
        // Some engines focus and scroll to the fragment again after Back.
        // Repair only a fragment reset for the same photo and route.
        if ((prior.hash === "#parking" || prior.hash === "#entrance") &&
            document.activeElement === document.getElementById(prior.hash.slice(1))){
          prior.button.focus({preventScroll:true});
          if (prior.y !== null) window.scrollTo({top:prior.y,left:0,behavior:"instant"});
          return;
        }
        if (document.activeElement === document.body) prior.button.focus({preventScroll:true});
        // Repair an anchor reset to the top, never undo a new scroll.
        if (prior.y > 0 && window.scrollY === 0 && document.activeElement === prior.button){
          window.scrollTo({top:prior.y,left:0,behavior:"instant"});
        }
      }, 0);
    }
  });

  function openLightbox(trigger){
    if (!lb || !lbImg) return;
    lastTrigger = trigger;
    var lang = document.documentElement.lang || "en";
    var u = UI[lang] || UI.en;
    lb.setAttribute("aria-label", u.dialogLabel);
    lbClose.textContent = u.closeZoom;
    lbClose.setAttribute("aria-label", u.closeZoom);
    lbImg.alt = trigger.getAttribute("data-alt") || trigger.getAttribute("data-caption") || "";
    // Keep the reviewed dish name and yuan amount intact in translated views.
    // Direction photos share this dialog, so restore normal translation for them.
    var isDish = !!trigger.closest(".dish-item, .hero-dish");
    lbCap.classList.toggle("notranslate", isDish);
    if (isDish) lbCap.setAttribute("translate", "no");
    else lbCap.removeAttribute("translate");
    lbCap.textContent = trigger.getAttribute("data-caption") || "";
    // Retain the hotel's official name even when the browser translates this dialog.
    if (trigger.classList.contains("route-view") && trigger.closest("#parking")){
      var hotel = document.querySelector("#parking .garage-route h2 span[translate=no]");
      var title = lbCap.textContent;
      var name = hotel && hotel.textContent;
      var offset = name ? title.indexOf(name) : -1;
      if (offset !== -1){
        lbCap.textContent = title.slice(0, offset);
        lbCap.appendChild(hotel.cloneNode(true));
        lbCap.appendChild(document.createTextNode(title.slice(offset + name.length)));
      }
    }
    document.getElementById("lb-detail").textContent = trigger.getAttribute("data-huwa") || "";
    lb.dataset.shape = trigger.classList.contains("route-view") ? "route" : isDish ? "dish" : "step";
    showPhoto(trigger);
    if (typeof lb.showModal === "function"){
      if (!lb.open) lb.showModal();
    } else {
      lb.setAttribute("open", "");
    }
    lb.scrollTop = 0;
    lbClose.focus();
  }
  function closeLightbox(restoreFocus){
    if (!isLightboxOpen()) return;
    if (typeof lb.close === "function" && lb.open){
      lb.close();
    } else {
      lb.removeAttribute("open");
    }
    clearPhoto();
    var trig = lastTrigger;
    lastTrigger = null;
    if (restoreFocus && trig && trig.isConnected && trig.focus){
      trig.focus({preventScroll:true});
    }
    // A system Back has already left the photo entry. Only a local
    // close (button, backdrop or Escape) still owns it.
    if (restoreFocus && onZoomEntry() && trig === zoomEntry.button) history.back();
  }

  if (lb){
    lb.addEventListener("cancel", function(ev){
      ev.preventDefault();
      closeLightbox(true);
    });
    lb.addEventListener("click", function(ev){
      if (ev.target === lb) closeLightbox(true);
    });
    lb.addEventListener("keydown", function(ev){
      if (ev.key !== "Tab") return;
      var focusables = lb.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])');
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (ev.shiftKey){
        if (document.activeElement === first || !lb.contains(document.activeElement)){
          ev.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last || !lb.contains(document.activeElement)){
          ev.preventDefault();
          first.focus();
        }
      }
    });
  }
  if (lbClose){
    lbClose.addEventListener("click", function(){ closeLightbox(true); });
  }

  // Read only explicit language selections, including links saved from the original single file.
  var local = document.documentElement.lang;
  var index = location.protocol === "file:" ? "index.html" : "";
  var siblings = Object.freeze({"en":"","zh-HK":"zh-hk/","ms":"ms/","ja":"ja/","ko":"ko/","zh-Hans":"zh-cn/"});

  // Remember only the last few menu stops in this document. An entry id
  // distinguishes Back/Forward from a fresh visit to the same menu link.
  var menuViews = new Map();
  var nav = window.navigation;
  if (nav && nav.currentEntry){
    nav.addEventListener("navigate", function(ev){
      var entry = nav.currentEntry;
      if (!ev.hashChange || !entry || !entry.id) return;
      var list = document.querySelector("article.is-view .dish-list");
      if (!list) return;
      var page = list.parentElement;
      var link = ev.sourceElement || document.activeElement;
      if (!link || !page.contains(link) || !link.matches("a,button")) link = null;
      if (link){
        var box = link.getBoundingClientRect();
        if (box.top < 0 || box.bottom > window.innerHeight) link = null;
      }
      menuViews.delete(entry.id);
      menuViews.set(entry.id, {page:page, y:window.scrollY, link:link});
      if (menuViews.size > 24) menuViews.delete(menuViews.keys().next().value);
    });
  }
  function resumeMenu(){
    var saved = nav && nav.currentEntry && menuViews.get(nav.currentEntry.id);
    if (!saved || !saved.page.classList.contains("is-view")) return false;
    window.scrollTo({top:saved.y,left:0,behavior:"instant"});
    if (saved.link){
      saved.link.focus({preventScroll:true});
      var box = saved.link.getBoundingClientRect();
      if (box.top < 0 || box.bottom > window.innerHeight){
        saved.link.scrollIntoView({block:"center",behavior:"instant"});
      }
    }
    return true;
  }

  // The entrance belongs to this menu visit, never to the next guest.
  // Keep the normal menu links intact for sharing and new tabs.
  var routeLinks = document.querySelectorAll('article.view:not(:first-child) a[href="#' + local + '"]');
  var menuVia = "";
  var nextMenu = null;
  function entranceKey(key){
    return key === "parking" || key === "entrance" ? key : "";
  }
  function carryEntrance(ev){
    nextMenu = null;
    var via = entranceKey(location.hash.slice(1)) || menuVia;
    if (!via || ev.defaultPrevented || ev.button !== 0 || ev.ctrlKey ||
        ev.metaKey || ev.shiftKey || ev.altKey) return;
    var link = ev.target.closest("a[href]");
    if (!link || link.target || link.hasAttribute("download")) return;
    var lang = link.hreflang || local;
    if (link.hash !== "#" + lang + "-menu" && link.hash !== "#" + lang + "-menu2") return;
    if (lang === local){
      if (link.hash !== location.hash) nextMenu = {hash:link.hash, via:via};
    } else if (nav && nav.activation && nav.currentEntry && link.closest(".lang-nav") &&
               link.origin === location.origin && typeof nav.updateCurrentEntry === "function"){
      // Keep the actual link usable without this script. The destination
      // can read just the outgoing entry for an ordinary language switch.
      try {
        var saved = nav.currentEntry.getState();
        if (saved == null || saved.huwaNext){
          nav.updateCurrentEntry({state:{huwaNext:link.hash, huwaVia:via}});
        }
      } catch (ignore) { /* The language link still works. */ }
    }
  }
  function menuArrival(){
    var move = nav && nav.activation;
    if (!move || move.navigationType !== "push" || !move.from ||
        move.entry !== nav.currentEntry) return "";
    var entry = move.from.getState();
    return entry && entry.huwaNext === location.hash ? entranceKey(entry.huwaVia) : "";
  }
  function menuKey(key){
    var via = "";
    if (key === local + "-menu" || key === local + "-menu2"){
      via = entranceKey(history.state && history.state.huwaVia);
      if (!via && nextMenu && nextMenu.hash === location.hash) via = nextMenu.via;
      if (!via) via = menuArrival();
      if (via && history.state == null){
        // Reuse the menu entry, so Back still takes exactly one step.
        try { history.replaceState({huwaVia:via}, ""); }
        catch (ignore) { /* The current page still has a usable Route link. */ }
      }
    }
    nextMenu = null;
    menuVia = via;
    for (var n = 0; n < routeLinks.length; n++){
      routeLinks[n].setAttribute("href", "#" + (via || local));
    }
    return key;
  }
  document.addEventListener("click", carryEntrance);

  function syncRoute(){
    closeLightbox(false);
    var key = menuKey(location.hash.slice(1));
    var skip = key.endsWith("-heading");
    var h = skip ? key.slice(0, -8) : key;
    if (!VALID.has(h)) h = local;
    var lang = baseLang(h);
    if (lang !== local) {
      var prefix = local === "en" ? "./" : "../";
      var hash = h === lang && !skip ? "" : "#" + h + (skip ? "-heading" : "");
      location.replace(prefix + siblings[lang] + index + hash);
      return;
    }
    var panels = document.querySelectorAll("main > article.view");
    for (var i=0; i<panels.length; ++i) {
      panels[i].classList.toggle("is-view", panels[i].id === h);
    }
    var garage = document.getElementById("parking");
    if (garage) garage.parentElement.classList.toggle("garage-selected", key === "parking");
    // Keep the chosen entrance across languages without copying query parameters.
    var links = document.getElementById(local).querySelectorAll(".lang-nav a[hreflang]:not([aria-current])");
    for (var j = 0; j < links.length; j++){
      var url = links[j].getAttribute("href").replace(/#(?:parking|entrance)$/, "");
      if (key === "parking" || key === "entrance") url += "#" + key;
      if (links[j].getAttribute("href") !== url) links[j].setAttribute("href", url);
    }
    hydrateActive(h);
    var u = UI[local] || UI.en;
    if (lbClose){
      lbClose.textContent = u.closeZoom;
      lbClose.setAttribute("aria-label", u.closeZoom);
    }
    if (lb) lb.setAttribute("aria-label", u.dialogLabel);
    if (skip) document.getElementById(h + "-heading").focus();
    resumeZoom();
  }

  function showParking(note){
    note.tabIndex = -1;
    note.focus({preventScroll:true});
    // A long route at large text sizes must start at its heading.
    var align = note.getBoundingClientRect().height > window.innerHeight ? "start" : "center";
    note.scrollIntoView({block:align,behavior:"instant"});
  }

  function showEntrance(heading){
    heading.focus({preventScroll:true});
    heading.scrollIntoView({block:"start",behavior:"instant"});
  }

  // A language switch starts at the top navigation. On return the browser may restore
  // that scroll position even though the shared URL points to the hotel note.
  window.addEventListener("pageshow", function(event){
    var target = location.hash;
    if (target !== "#parking" && target !== "#entrance") return;
    var entry = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
    if (!event.persisted && (!entry || entry.type !== "back_forward")) return;
    setTimeout(function(){
      var note = document.getElementById(target.slice(1));
      if (!note || location.hash !== target || isLightboxOpen()) return;
      var bounds = note.getBoundingClientRect();
      if (bounds.height && (bounds.top < 0 || bounds.bottom > innerHeight)){
        if (target === "#parking") showParking(note);
        else showEntrance(note);
      }
    }, 0);
  });
  window.addEventListener("hashchange", function(){
    syncRoute();
    if (isLightboxOpen()) return;
    // A menu visit can hide the original target before WebKit restores it.
    if (location.hash === "#parking"){
      var note = document.getElementById("parking");
      if (note){
        showParking(note);
        return;
      }
    }
    if (location.hash === "#entrance"){
      var entrance = document.getElementById("entrance");
      if (entrance){
        showEntrance(entrance);
        return;
      }
    }
    if (resumeMenu()) return;
    window.scrollTo({top:0,left:0,behavior:"instant"});
    var active = document.querySelector("main > article.is-view h1");
    if (active && !location.hash.endsWith("-heading")) active.focus({preventScroll:true});
  });
  prepareRoutes();
  syncRoute();
  if (earlyPhoto && earlyPhoto.closest("article.is-view") && !isLightboxOpen() &&
      !location.hash.endsWith("-heading")){
    // A fragment jump can run after DOMContentLoaded. Restore the same photo once
    // the browser has positioned the page, unless the visitor has moved on.
    var earlyHash = location.hash;
    requestAnimationFrame(function(){
      var photo = earlyPhoto;
      earlyPhoto = null;
      if (location.hash !== earlyHash || isLightboxOpen() || !photo.closest("article.is-view") ||
          (document.activeElement !== photo && document.activeElement !== document.body)) return;
      photo.focus({preventScroll:true});
      window.scrollBy({top:photo.getBoundingClientRect().top - earlyOffset,behavior:"instant"});
    });
  } else earlyPhoto = null;

  document.addEventListener("click", function(ev){
    var skip = ev.target.closest("a.skip-link");
    if (skip){
      var targetId = (skip.getAttribute("href") || "").slice(1);
      var heading = document.getElementById(targetId);
      if (heading){
        ev.preventDefault();
        heading.focus();
      }
      return;
    }
    var trig = ev.target.closest("button.zoom-trigger, button.route-view");
    if (trig){
      if (ev.isTrusted && !isLightboxOpen()) rememberZoom(trig);
      openLightbox(trig);
      return;
    }
    var kwBtn = ev.target.closest("button[data-copy-kw]");
    if (kwBtn){
      handleCopy(kwBtn, "kw");
      return;
    }
    var copyBtn = ev.target.closest("button[data-copy-lang]");
    if (copyBtn){
      handleCopy(copyBtn, "addr");
    }
  });

  function selectTargetNode(code, selector){
    var view = document.getElementById(code);
    if (!view) return;
    var el = view.querySelector(selector);
    if (!el || !window.getSelection) return;
    try {
      var range = document.createRange();
      range.selectNodeContents(el);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    } catch(e) {}
  }

  function setCopyStatus(btn, msg){
    var wrap = btn.closest(".copy-wrap");
    var st = wrap ? wrap.querySelector(".copy-status") : null;
    if (!st) return;
    st.textContent = msg;
    // Keep copy feedback out of the flow and clear only this message.
    var id = copyGeneration;
    window.setTimeout(function(){
      if (id === copyGeneration) st.textContent = "";
    }, 4700);
  }

  function tryExecCopy(text){
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    var ok = false;
    try {
      ok = document.execCommand("copy") === true;
    } catch(e) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  var copyGeneration = 0;
  function cancelPendingCopy(){
    copyGeneration++;
    // Only the most recent action can describe what is on the clipboard.
    var statuses = document.querySelectorAll(".copy-status");
    for (var i = 0; i < statuses.length; i++){
      if (statuses[i].textContent) statuses[i].textContent = "";
    }
  }
  window.addEventListener("hashchange", cancelPendingCopy);
  window.addEventListener("pagehide", cancelPendingCopy);

  function handleCopy(btn, kind){
    var code = (kind === "kw" ? btn.getAttribute("data-copy-kw") : btn.getAttribute("data-copy-lang")) || "en";
    var u = UI[code] || UI.en;
    var text = kind === "kw" ? (KW[code] || "") : (ADDR[code] || "");
    var okMsg = kind === "kw" ? u.kwCopied : u.copied;
    var failMsg = kind === "kw" ? u.kwManualCopy : u.manualCopy;
    var selSelector = kind === "kw" ? ".amap-kw-text" : ".address-cn";
    cancelPendingCopy();
    var attempt = copyGeneration, origin = location.href;
    var view = document.getElementById(code);

    function stillHere(){
      return attempt === copyGeneration && location.href === origin &&
        view && view.contains(btn) && btn.getClientRects().length > 0 &&
        !document.querySelector("dialog[open]");
    }
    function onSuccess(){
      if (!stillHere()) return;
      setCopyStatus(btn, okMsg);
      btn.focus({preventScroll:true});
    }
    function onFailure(){
      if (!stillHere()) return;
      btn.focus({preventScroll:true});
      setCopyStatus(btn, failMsg);
      selectTargetNode(code, selSelector);
      var target = view.querySelector(selSelector), wrap = btn.closest(".copy-wrap");
      if (!target || !wrap) return;
      var viewport = window.visualViewport;
      var y = viewport ? viewport.offsetTop : 0;
      var h = viewport && viewport.height || window.innerHeight;
      var a = target.getBoundingClientRect(), b = wrap.getBoundingClientRect();
      var top = Math.min(a.top, b.top), bottom = Math.max(a.bottom, b.bottom);
      if (bottom - top > h - 24) {
        top = a.top;
        bottom = a.bottom;
      }
      if (top < y + 12 || bottom > y + h - 12) {
        var delta = bottom - top > h - 24 ? top - y - 12 : (top + bottom - h) / 2 - y;
        window.scrollBy({top:delta, behavior:"instant"});
      }
    }
    function copyFallback(){
      if (!stillHere()) return;
      if (tryExecCopy(text)) onSuccess();
      else onFailure();
    }
    try {
      var clipboard = navigator.clipboard;
      if (clipboard && typeof clipboard.writeText === "function"){
        clipboard.writeText(text).then(onSuccess, copyFallback);
        return;
      }
    } catch (error) {
      // Embedded browsers can block access synchronously.
    }
    copyFallback();
  }
})();
