const notice=document.getElementById('notice');
try {
  await import('./app.mjs');
  document.documentElement.dataset.scannerReady='4.2';
  document.getElementById('scan').disabled=false;
  document.getElementById('auto').disabled=false;
  notice.textContent='V4.2 ready. Start a scan to connect to Delta Exchange India public market data.';
} catch(error) {
  document.documentElement.dataset.scannerReady='error';
  notice.textContent='V4.2 startup failed: '+error.message+' — verify the complete assets/v4.2 folder and Pages deployment.';
  document.getElementById('health').textContent='STARTUP ERROR';
  console.error(error);
}
