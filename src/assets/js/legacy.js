/* behaviours for charts migrated from the original articles */
(function(){
  var d=document.documentElement; d.classList.add('l-js-on','l-js');
  var sel='.lg .l-rv,.lg .l-fig,.lg .l-cut,.lg .l-viz,.lg .l-bar-fill,.lg .l-bar-up,.lg figure,.lg [data-survey],.lg .l-aio-bars,.lg .l-survey,.lg .l-chapter,.lg .l-sec';
  var els=[].slice.call(document.querySelectorAll(sel));
  function show(el){el.classList.add('l-seen','l-in-view','l-in','l-grew');}
  if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion:reduce)').matches){els.forEach(show);}
  else{var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){show(e.target);io.unobserve(e.target);}});},{threshold:.12,rootMargin:'0px 0px -6% 0px'});els.forEach(function(el){io.observe(el);});}
  /* tabbed panels */
  var tabs=[].slice.call(document.querySelectorAll('.lg .l-diag-tabs button'));
  tabs.forEach(function(b){b.addEventListener('click',function(){tabs.forEach(function(x){x.setAttribute('aria-selected',x===b);});document.querySelectorAll('.lg .l-diag-panel').forEach(function(p){p.classList.toggle('l-on',p.id===b.dataset.t);});});});
  /* interactive tree */
  var tree=document.querySelector('.lg .l-tree'),st=document.querySelectorAll('.lg .l-tstage');
  if(tree&&st.length){var pin=null;function act(s){st.forEach(function(x){x.classList.toggle('l-active',x===s);x.classList.remove('l-next-hint');});if(s){var n=s.nextElementSibling;if(n&&n.classList.contains('l-tstage'))n.classList.add('l-next-hint');tree.classList.add('l-has-active');}else tree.classList.remove('l-has-active');}
    st.forEach(function(s){s.addEventListener('mouseenter',function(){act(s);});s.addEventListener('mouseleave',function(){if(!pin)act(null);});s.addEventListener('focus',function(){act(s);});s.addEventListener('click',function(){pin=pin===s?null:s;act(pin);});});}
})();
