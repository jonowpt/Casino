// Firebase web config (identifies the project; not a secret).
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyAGfFMI3MDDSd52h1_NXKuUkhgjwrNCirM",
  authDomain: "kitchen-table-cards.firebaseapp.com",
  databaseURL: "https://kitchen-table-cards-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "kitchen-table-cards",
  storageBucket: "kitchen-table-cards.firebasestorage.app",
  messagingSenderId: "257692436171",
  appId: "1:257692436171:web:569186da5e0c754601fd4e"
};

// Turn alerts: the Cloudflare Worker that sends the push (see push/worker.js). Empty url hides the feature.
window.PUSH = { url: 'https://cartas-push.jonowpt.workers.dev', key: 'BD4Pkw_JIzhJ9spVreJ7w99e_RC9iUE6INSDhlREDHAwVuSWgFCIk6qTYcCI3M2-ywocVx3jM-W8V5ZoaO23Q90' };
