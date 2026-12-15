(function () {
  var CFG = {
    apiKey: "AIzaSyALt0dnOsanXiZ-C_CVFFTcdJN3PIz8aAs",
    authDomain: "multiverso-comentarios.firebaseapp.com",
    projectId: "multiverso-comentarios",
    storageBucket: "multiverso-comentarios.firebasestorage.app",
    messagingSenderId: "327957523125",
    appId: "1:327957523125:web:5d2c5da0c300a8c6eb6cfc"
  };
  var ADMIN = "cardinalarte@gmail.com";
  var V = "10.12.2";
  var box = document.getElementById("comentarios");
  if (!box) return;
  var slug = location.pathname.replace(/\/+$/, "").split("/").pop();

  var T = {
    titulo: "Comentários",
    vazio: "Ainda ninguém comentou. Sê o primeiro.",
    entrar: "Entrar com Google para comentar",
    nota: "O teu nome do Google aparece junto ao comentário.",
    placeholder: "Escreve o teu comentário…",
    publicar: "Publicar comentário",
    sair: "Sair",
    eliminar: "Eliminar",
    confirmar: "Eliminar este comentário?",
    erro: "Não foi possível publicar. Tenta outra vez.",
    erroCarregar: "Não foi possível carregar os comentários agora."
  };

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function load(src) {
    return new Promise(function (ok, ko) {
      var s = document.createElement("script");
      s.src = src; s.onload = ok; s.onerror = ko;
      document.head.appendChild(s);
    });
  }
  function fdate(ts) {
    if (!ts || !ts.toDate) return "";
    var m = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
    var d = ts.toDate();
    return d.getDate() + " de " + m[d.getMonth()] + " de " + d.getFullYear();
  }

  var h = el("h2", null, T.titulo);
  var list = el("div", "cm-list");
  var form = el("div", "cm-form");
  box.appendChild(h); box.appendChild(list); box.appendChild(form);

  var started = false;
  function start() {
    if (started) return; started = true;
    var base = "https://www.gstatic.com/firebasejs/" + V + "/";
    load(base + "firebase-app-compat.js")
      .then(function () { return Promise.all([load(base + "firebase-auth-compat.js"), load(base + "firebase-firestore-compat.js")]); })
      .then(init)
      .catch(function () { list.appendChild(el("p", "cm-msg", T.erroCarregar)); });
  }

  function init() {
    firebase.initializeApp(CFG);
    var auth = firebase.auth(), db = firebase.firestore();
    var user = null, docs = [];

    function renderList() {
      list.textContent = "";
      if (!docs.length) { list.appendChild(el("p", "cm-msg", T.vazio)); return; }
      docs.forEach(function (d) {
        var c = d.data();
        var item = el("div", "cm-item");
        var head = el("div", "cm-head");
        head.appendChild(el("b", null, c.name || "Leitor"));
        head.appendChild(el("span", null, " · " + fdate(c.createdAt)));
        item.appendChild(head);
        item.appendChild(el("p", "cm-text", c.text));
        var mine = user && c.uid === user.uid;
        var admin = user && user.email === ADMIN && user.emailVerified;
        if (mine || admin) {
          var b = el("button", "cm-link", T.eliminar);
          b.type = "button";
          b.onclick = function () { if (window.confirm(T.confirmar)) d.ref.delete(); };
          item.appendChild(b);
        }
        list.appendChild(item);
      });
    }

    function renderForm() {
      form.textContent = "";
      if (!user) {
        var b = el("button", "cm-btn", T.entrar);
        b.type = "button";
        b.onclick = function () {
          var p = new firebase.auth.GoogleAuthProvider();
          auth.signInWithPopup(p).catch(function (e) {
            if (e && e.code === "auth/popup-blocked") auth.signInWithRedirect(p);
          });
        };
        form.appendChild(b);
        form.appendChild(el("p", "cm-note", T.nota));
        return;
      }
      var ta = el("textarea");
      ta.id = "cm-texto"; ta.maxLength = 1000; ta.rows = 4; ta.placeholder = T.placeholder;
      var row = el("div", "cm-row");
      var send = el("button", "cm-btn", T.publicar); send.type = "button";
      var out = el("button", "cm-link", T.sair); out.type = "button";
      var count = el("span", "cm-count", "0/1000");
      var err = el("p", "cm-msg");
      ta.oninput = function () { count.textContent = ta.value.length + "/1000"; };
      out.onclick = function () { auth.signOut(); };
      send.onclick = function () {
        var t = ta.value.trim();
        if (!t) return;
        send.disabled = true; err.textContent = "";
        db.collection("comments").add({
          slug: slug,
          uid: user.uid,
          name: (user.displayName || "Leitor").slice(0, 80),
          text: t.slice(0, 1000),
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        }).then(function () { ta.value = ""; count.textContent = "0/1000"; })
          .catch(function () { err.textContent = T.erro; })
          .then(function () { send.disabled = false; });
      };
      row.appendChild(send); row.appendChild(out); row.appendChild(count);
      form.appendChild(ta); form.appendChild(row); form.appendChild(err);
    }

    db.collection("comments").where("slug", "==", slug).onSnapshot(function (snap) {
      docs = snap.docs.slice().sort(function (a, b) {
        var x = a.data().createdAt, y = b.data().createdAt;
        return (y ? y.toMillis() : Date.now()) - (x ? x.toMillis() : Date.now());
      });
      renderList();
    }, function () { list.textContent = ""; list.appendChild(el("p", "cm-msg", T.erroCarregar)); });

    auth.onAuthStateChanged(function (u) { user = u; renderForm(); renderList(); });
  }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es, o) {
      if (es[0].isIntersecting) { o.disconnect(); start(); }
    }, { rootMargin: "400px" }).observe(box);
  } else { start(); }
})();
