const notice=document.getElementById('notice');
try {
  await import('./app.mjs');
  document.documentElement.dataset.scannerReady='4.3';
  document.getElementById('scan').disabled=false;
  document.getElementById('auto').disabled=false;
  notice.textContent='V4.3 ready. Start a scan to connect to Delta Exchange India public market data.';
} catch(error) {
  document.documentElement.dataset.scannerReady='error';
  notice.textContent='V4.3 startup failed: '+error.message+' — verify the complete assets/v4.3 folder and Pages deployment.';
  document.getElementById('health').textContent='STARTUP ERROR';
  console.error(error);
}
