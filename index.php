<?php
// The editor runs entirely in the browser; this PHP entry point serves the static app.
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
readfile(__DIR__ . '/index.html');
