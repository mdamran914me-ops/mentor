/* ==========================================================================
   MENTOR — Production Interactive Script
   Powers the Live 2D Trackpad Simulator, Real Telemetry, and Presets
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Elements
  const simTouchpad = document.getElementById('simTouchpad');
  const fingerIndicator = document.getElementById('fingerIndicator');
  const virtualCursor = document.getElementById('virtualCursor');
  const cursorRipple = document.getElementById('cursorRipple');
  const pcCanvas = document.getElementById('pcCanvas');
  const touchHint = document.getElementById('touchHint');
  
  // Telemetry Displays
  const tDelta = document.getElementById('tDelta');
  const tLatency = document.getElementById('tLatency');
  const lastPacket = document.getElementById('lastPacket');
  
  // Buttons
  const btnLeftClick = document.getElementById('btnLeftClick');
  const btnRightClick = document.getElementById('btnRightClick');
  
  // Presets
  const presetGlide = document.getElementById('presetGlide');
  const presetScroll = document.getElementById('presetScroll');
  const presetClick = document.getElementById('presetClick');
  const presetCenter = document.getElementById('presetCenter');

  // Simulator State
  let cursorX = 180;
  let cursorY = 150;
  let isInteracting = false;
  let lastTouchX = null;
  let lastTouchY = null;
  let packetCounter = 1042;
  let idleAnimationTimer = null;

  // Viewport bounds
  function getCanvasBounds() {
    if (!pcCanvas) return { minX: 10, maxX: 340, minY: 10, maxY: 320 };
    return {
      minX: 10,
      maxX: Math.max(100, pcCanvas.clientWidth - 30),
      minY: 10,
      maxY: Math.max(100, pcCanvas.clientHeight - 30)
    };
  }

  function updateTelemetry(dx, dy, packetType = 'm') {
    packetCounter++;
    const latency = (0.4 + Math.random() * 0.35).toFixed(1);
    
    if (tDelta) {
      const signX = dx >= 0 ? '+' : '';
      const signY = dy >= 0 ? '+' : '';
      tDelta.textContent = `(${signX}${dx}, ${signY}${dy})`;
    }

    if (tLatency) {
      tLatency.textContent = `${latency} ms`;
    }

    if (lastPacket) {
      if (packetType === 'm') {
        const signX = dx >= 0 ? '+' : '';
        const signY = dy >= 0 ? '+' : '';
        lastPacket.textContent = `m ${signX}${dx} ${signY}${dy} [5 bytes] • ${latency}ms latency`;
      } else if (packetType === 's') {
        lastPacket.textContent = `s ${dx} [4 bytes] • Hardware Wheel Delta`;
      } else if (packetType === 'click') {
        lastPacket.textContent = `c ${dx} [6 bytes] • Win32 Input Dispatched`;
      }
    }
  }

  function setCursorPos(x, y) {
    const bounds = getCanvasBounds();
    cursorX = Math.max(bounds.minX, Math.min(bounds.maxX, x));
    cursorY = Math.max(bounds.minY, Math.min(bounds.maxY, y));

    if (virtualCursor) {
      virtualCursor.style.transform = `translate(${cursorX}px, ${cursorY}px)`;
    }
  }

  function moveCursorRelative(dx, dy) {
    setCursorPos(cursorX + dx * 1.35, cursorY + dy * 1.35);
    updateTelemetry(dx, dy, 'm');
  }

  function triggerClickEffect(button = 'left') {
    if (!virtualCursor) return;
    virtualCursor.classList.add('clicking');
    updateTelemetry(button === 'left' ? 'left' : 'right', 0, 'click');

    setTimeout(() => {
      virtualCursor.classList.remove('clicking');
    }, 240);
  }

  // 2. Interactive Trackpad Events
  if (simTouchpad) {
    simTouchpad.addEventListener('pointerdown', (e) => {
      isInteracting = true;
      simTouchpad.classList.add('touching');
      if (touchHint) touchHint.style.opacity = '0.15';
      if (fingerIndicator) fingerIndicator.style.display = 'block';

      const rect = simTouchpad.getBoundingClientRect();
      lastTouchX = e.clientX - rect.left;
      lastTouchY = e.clientY - rect.top;

      if (fingerIndicator) {
        fingerIndicator.style.left = `${lastTouchX}px`;
        fingerIndicator.style.top = `${lastTouchY}px`;
      }

      // Stop idle animation on touch
      if (idleAnimationTimer) {
        clearInterval(idleAnimationTimer);
        idleAnimationTimer = null;
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (!isInteracting || !simTouchpad) return;

      const rect = simTouchpad.getBoundingClientRect();
      const currentX = e.clientX - rect.left;
      const currentY = e.clientY - rect.top;

      // Update finger position clamped inside touchpad
      if (fingerIndicator) {
        const clampedX = Math.max(14, Math.min(rect.width - 14, currentX));
        const clampedY = Math.max(14, Math.min(rect.height - 14, currentY));
        fingerIndicator.style.left = `${clampedX}px`;
        fingerIndicator.style.top = `${clampedY}px`;
      }

      if (lastTouchX !== null && lastTouchY !== null) {
        const dx = Math.round(currentX - lastTouchX);
        const dy = Math.round(currentY - lastTouchY);

        if (dx !== 0 || dy !== 0) {
          moveCursorRelative(dx, dy);
        }
      }

      lastTouchX = currentX;
      lastTouchY = currentY;
    });

    window.addEventListener('pointerup', () => {
      if (isInteracting) {
        isInteracting = false;
        if (simTouchpad) simTouchpad.classList.remove('touching');
        if (touchHint) touchHint.style.opacity = '1';
        if (fingerIndicator) fingerIndicator.style.display = 'none';
        lastTouchX = null;
        lastTouchY = null;
      }
    });

    // Tap to click
    simTouchpad.addEventListener('click', () => {
      triggerClickEffect('left');
    });
  }

  // 3. Hardware Button Clicks
  if (btnLeftClick) {
    btnLeftClick.addEventListener('click', () => {
      triggerClickEffect('left');
    });
  }

  if (btnRightClick) {
    btnRightClick.addEventListener('click', () => {
      triggerClickEffect('right');
    });
  }

  // 4. Quick Simulator Presets
  if (presetGlide) {
    presetGlide.addEventListener('click', () => {
      let step = 0;
      const totalSteps = 40;
      const startX = cursorX;
      const startY = cursorY;
      const targetDx = 140;
      const targetDy = -60;

      const glideInterval = setInterval(() => {
        step++;
        const progress = step / totalSteps;
        // Smooth sine ease in-out
        const ease = 0.5 - 0.5 * Math.cos(progress * Math.PI);
        const curX = startX + targetDx * ease;
        const curY = startY + targetDy * ease;
        setCursorPos(curX, curY);

        const deltaX = Math.round(Math.sin(step * 0.2) * 6);
        const deltaY = Math.round(Math.cos(step * 0.2) * 4);
        updateTelemetry(deltaX, deltaY, 'm');

        if (step >= totalSteps) {
          clearInterval(glideInterval);
        }
      }, 16);
    });
  }

  if (presetScroll) {
    presetScroll.addEventListener('click', () => {
      updateTelemetry(1, 0, 's');
      if (virtualCursor) {
        virtualCursor.style.transform = `translate(${cursorX}px, ${cursorY - 8}px)`;
        setTimeout(() => {
          virtualCursor.style.transform = `translate(${cursorX}px, ${cursorY}px)`;
        }, 120);
      }
    });
  }

  if (presetClick) {
    presetClick.addEventListener('click', () => {
      triggerClickEffect('left');
    });
  }

  if (presetCenter) {
    presetCenter.addEventListener('click', () => {
      const bounds = getCanvasBounds();
      setCursorPos((bounds.minX + bounds.maxX) / 2, (bounds.minY + bounds.maxY) / 2);
      updateTelemetry(0, 0, 'm');
    });
  }

  // 5. Phone Tabs Switching (Visual preview)
  const phoneTabs = document.querySelectorAll('.p-tab');
  phoneTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      phoneTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
    });
  });

  // 6. FAQ Accordion Toggle
  const faqCards = document.querySelectorAll('.faq-card');
  faqCards.forEach(card => {
    const header = card.querySelector('.faq-header');
    if (header) {
      header.addEventListener('click', () => {
        const wasActive = card.classList.contains('active');
        faqCards.forEach(c => {
          c.classList.remove('active');
          const toggle = c.querySelector('.faq-toggle');
          if (toggle) toggle.textContent = '+';
        });

        if (!wasActive) {
          card.classList.add('active');
          const toggle = card.querySelector('.faq-toggle');
          if (toggle) toggle.textContent = '−';
        }
      });
    }
  });

  // 7. Navbar Shadow on Scroll
  const navbar = document.getElementById('navbar');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 20) {
      navbar.style.borderBottomColor = 'rgba(255, 255, 255, 0.12)';
      navbar.style.boxShadow = '0 10px 30px rgba(0, 0, 0, 0.7)';
    } else {
      navbar.style.borderBottomColor = 'rgba(255, 255, 255, 0.08)';
      navbar.style.boxShadow = 'none';
    }
  });

  // 8. Codeberg Release Auto-Sync & CLI Controller
  const CODEBERG_REPO = 'Md-Amran/Mentor';
  const CODEBERG_API = `https://codeberg.org/api/v1/repos/${CODEBERG_REPO}/releases/latest`;

  let currentReleaseTag = 'V1.2.0';
  let currentCliOS = 'powershell';
  let currentCliMode = 'install';

  const bannerB64 = '4paI4paI4paI4pWXICAg4paI4paI4paI4pWX4paI4paI4paI4paI4paI4paI4paI4pWX4paI4paI4paI4pWXICAg4paI4paI4pWX4paI4paI4paI4paI4paI4paI4paI4paI4pWXIOKWiOKWiOKWiOKWiOKWiOKWiOKVlyDilojilojilojilojilojilojilZcgICAgIOKWiOKWiOKWiOKWiOKWiOKWiOKVlyDilojilojilZcgICDilojilojilZcK4paI4paI4paI4paI4pWXIOKWiOKWiOKWiOKWiOKVkeKWiOKWiOKVlOKVkOKVkOKVkOKVkOKVneKWiOKWiOKWiOKWiOKVlyAg4paI4paI4pWR4pWa4pWQ4pWQ4paI4paI4pWU4pWQ4pWQ4pWd4paI4paI4pWU4pWQ4pWQ4pWQ4paI4paI4pWX4paI4paI4pWU4pWQ4pWQ4paI4paI4pWXICAgIOKWiOKWiOKVlOKVkOKVkOKWiOKWiOKVl+KVmuKWiOKWiOKVlyDilojilojilZTilZ0K4paI4paI4pWU4paI4paI4paI4paI4pWU4paI4paI4pWR4paI4paI4paI4paI4paI4pWXICDilojilojilZTilojilojilZcg4paI4paI4pWRICAg4paI4paI4pWRICAg4paI4paI4pWRICAg4paI4paI4pWR4paI4paI4paI4paI4paI4paI4pWU4pWdICAgIOKWiOKWiOKWiOKWiOKWiOKWiOKVlOKVnSDilZrilojilojilojilojilZTilZ0gCuKWiOKWiOKVkeKVmuKWiOKWiOKVlOKVneKWiOKWiOKVkeKWiOKWiOKVlOKVkOKVkOKVnSAg4paI4paI4pWR4pWa4paI4paI4pWX4paI4paI4pWRICAg4paI4paI4pWRICAg4paI4paI4pWRICAg4paI4paI4pWR4paI4paI4pWU4pWQ4pWQ4paI4paI4pWXICAgIOKWiOKWiOKVlOKVkOKVkOKWiOKWiOKVlyAg4pWa4paI4paI4pWU4pWdICAK4paI4paI4pWRIOKVmuKVkOKVnSDilojilojilZHilojilojilojilojilojilojilojilZfilojilojilZEg4pWa4paI4paI4paI4paI4pWRICAg4paI4paI4pWRICAg4pWa4paI4paI4paI4paI4paI4paI4pWU4pWd4paI4paI4pWRICDilojilojilZEgICAg4paI4paI4paI4paI4paI4paI4pWU4pWdICAg4paI4paI4pWRICAgCuKVmuKVkOKVnSAgICAg4pWa4pWQ4pWd4pWa4pWQ4pWQ4pWQ4pWQ4pWQ4pWQ4pWd4pWa4pWQ4pWdICDilZrilZDilZDilZDilZ0gICDilZrilZDilZ0gICAg4pWa4pWQ4pWQ4pWQ4pWQ4pWQ4pWdIOKVmuKVkOKVnSAg4pWa4pWQ4pWdICAgIOKVmuKVkOKVkOKVkOKVkOKVkOKVnSAgICDilZrilZDilZ0gICAK4paI4paI4paI4paI4paI4paI4paI4pWX4paI4paI4pWXICAg4paI4paI4pWX4paI4paI4pWXICAgICDilojilojilojilojilojilojilojilZfilojilojilZcg4paI4paI4paI4paI4paI4paI4pWXICDilojilojilZcg4paI4paI4paI4paI4paI4paI4pWXICDilojilojilojilojilojilZcg4paI4paI4paI4paI4paI4paI4pWXCuKVmuKVkOKVkOKWiOKWiOKWiOKVlOKVneKWiOKWiOKVkSAgIOKWiOKWiOKVkeKWiOKWiOKVkSAgICAg4paI4paI4pWU4pWQ4pWQ4pWQ4pWQ4pWd4paI4paI4pWR4paI4paI4pWU4pWQ4pWQ4pWQ4paI4paI4pWX4paI4paI4pWU4pWQ4pWQ4paI4paI4pWX4paI4paI4pWU4pWQ4pWQ4paI4paI4pWXCiAg4paI4paI4paI4pWU4pWdIOKWiOKWiOKVkSAgIOKWiOKWiOKVkeKWiOKWiOKVkSAgICAg4paI4paI4paI4paI4paI4pWXICDilojilojilZHilojilojilZEgICDilojilojilZHilojilojilojilojilojilojilojilZHilojilojilojilojilojilojilZTilZ0KIOKWiOKWiOKWiOKVlOKVnSAg4paI4paI4pWRICAg4paI4paI4pWR4paI4paI4pWRICAgICDilojilojilZTilZDilZDilZ0gIOKWiOKWiOKVkeKWiOKWiOKVkeKWhOKWhCDilojilojilZHilojilojilZTilZDilZDilojilojilZHilojilojilZTilZDilZDilojilojilZcK4paI4paI4paI4paI4paI4paI4paI4pWX4pWa4paI4paI4paI4paI4paI4paI4pWU4pWd4paI4paI4paI4paI4paI4paI4paI4pWX4paI4paI4pWRICAgICDilojilojilZHilZrilojilojilojilojilojilojilZTilZ3ilojilojilZEgIOKWiOKWiOKVkeKWiOKWiOKVkSAg4paI4paI4pWRCuKVmuKVkOKVkOKVkOKVkOKVkOKVkOKVkOKVnSDilZrilZDilZDilZDilZDilZDilZ0g4pWa4pWQ4pWQ4pWQ4pWQ4pWQ4pWQ4pWd4pWa4pWQ4pWdICAgICDilZrilZDilZ0g4pWa4pWQ4pWQ4paA4paA4pWQ4pWdIOKVmuKVkOKVnSAg4pWa4pWQ4pWd4pWa4pWQ4pWdICDilZrilZDilZ0KIOKWiOKWiOKWiOKWiOKWiOKVlyDilojilojilZcgICAg4paI4paI4pWXICAgICAg4paI4paI4paI4paI4paI4pWXIOKWiOKWiOKWiOKWiOKWiOKWiOKVlyAK4paI4paI4pWU4pWQ4pWQ4paI4paI4pWX4paI4paI4pWRICAgIOKWiOKWiOKVkSAgICAg4paI4paI4pWU4pWQ4pWQ4paI4paI4pWX4paI4paI4pWU4pWQ4pWQ4paI4paI4pWXCuKWiOKWiOKWiOKWiOKWiOKWiOKWiOKVkeKWiOKWiOKVkSAgICDilojilojilZEgICAgIOKWiOKWiOKWiOKWiOKWiOKWiOKWiOKVkeKWiOKWiOKWiOKWiOKWiOKWiOKVlOKVnQrilojilojilZTilZDilZDilojilojilZHilojilojilZEgICAg4paI4paI4pWRICAgICDilojilojilZTilZDilZDilojilojilZHilojilojilZTilZDilZDilojilojilZcK4paI4paI4pWRICDilojilojilZHilojilojilZEgICAg4paI4paI4paI4paI4paI4paI4paI4pWX4paI4paI4pWRICDilojilojilZHilojilojilojilojilojilojilZTilZ0K4pWa4pWQ4pWdICDilZrilZDilZ3ilZrilZDilZ0gICAg4pWa4pWQ4pWQ4pWQ4pWQ4pWQ4pWQ4pWd4pWa4pWQ4pWdICDilZrilZDilZ3ilZrilZDilZDilZDilZDilZDilZ0=';

  const psBannerPrefix = `[Console]::OutputEncoding = [Text.Encoding]::UTF8; Clear-Host; Write-Host ([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('${bannerB64}'))) -ForegroundColor White; Write-Host "\`n==========================================================================" -ForegroundColor DarkGray;`;

  const cliCommands = {
    powershell: {
      install: `& { ${psBannerPrefix} Write-Host " >> Mode: Download and Auto-Install MENTOR PC Ecosystem" -ForegroundColor Cyan; Write-Host "==========================================================================\`n" -ForegroundColor DarkGray; Write-Host ">> Checking latest release on Codeberg..." -ForegroundColor Gray; $r = irm "https://codeberg.org/api/v1/repos/Md-Amran/Mentor/releases/latest"; Write-Host ">> Detected latest release: $($r.tag_name)" -ForegroundColor Green; $u = ($r.assets | ? { $_.name -like "*Setup*.exe" } | select -first 1).browser_download_url; if (-not $u) { $u = "https://codeberg.org/Md-Amran/Mentor/releases/download/$($r.tag_name)/MENTOR_Setup.exe" }; $f = $env:USERPROFILE + "\\Downloads\\MENTOR_Setup.exe"; Write-Host ">> Downloading MENTOR_Setup.exe..." -ForegroundColor White; curl.exe -# -L -o $f $u; Write-Host "\`n>> [SUCCESS] Launching installer..." -ForegroundColor Green; Start-Process $f }`,
      download: `& { ${psBannerPrefix} Write-Host " >> Mode: Download Only (Save to Downloads Folder)" -ForegroundColor Cyan; Write-Host "==========================================================================\`n" -ForegroundColor DarkGray; Write-Host ">> Checking latest release on Codeberg..." -ForegroundColor Gray; $r = irm "https://codeberg.org/api/v1/repos/Md-Amran/Mentor/releases/latest"; Write-Host ">> Detected latest release: $($r.tag_name)" -ForegroundColor Green; $u = ($r.assets | ? { $_.name -like "*Setup*.exe" } | select -first 1).browser_download_url; if (-not $u) { $u = "https://codeberg.org/Md-Amran/Mentor/releases/download/$($r.tag_name)/MENTOR_Setup.exe" }; $f = $env:USERPROFILE + "\\Downloads\\MENTOR_Setup.exe"; Write-Host ">> Downloading MENTOR_Setup.exe..." -ForegroundColor White; curl.exe -# -L -o $f $u; Write-Host "\`n>> [SUCCESS] File saved directly to: $f" -ForegroundColor Green }`,
      prompt: '>',
      title: 'Windows PowerShell'
    },
    cmd: {
      install: `powershell -Command "& { ${psBannerPrefix} Write-Host ' >> Mode: Download and Auto-Install MENTOR PC Ecosystem' -ForegroundColor Cyan; Write-Host '==========================================================================\`n' -ForegroundColor DarkGray; Write-Host '>> Checking latest release on Codeberg...' -ForegroundColor Gray; $r = irm 'https://codeberg.org/api/v1/repos/Md-Amran/Mentor/releases/latest'; Write-Host ('>> Detected latest release: ' + $r.tag_name) -ForegroundColor Green; $u = ($r.assets | ? { $_.name -like '*Setup*.exe' } | select -first 1).browser_download_url; if (-not $u) { $u = 'https://codeberg.org/Md-Amran/Mentor/releases/download/' + $r.tag_name + '/MENTOR_Setup.exe' }; $f = $env:USERPROFILE + '\\Downloads\\MENTOR_Setup.exe'; Write-Host '>> Downloading MENTOR_Setup.exe...' -ForegroundColor White; curl.exe -# -L -o $f $u; Write-Host '\`n>> [SUCCESS] Launching installer...' -ForegroundColor Green; Start-Process $f }"`,
      download: `powershell -Command "& { ${psBannerPrefix} Write-Host ' >> Mode: Download Only (Save to Downloads Folder)' -ForegroundColor Cyan; Write-Host '==========================================================================\`n' -ForegroundColor DarkGray; Write-Host '>> Checking latest release on Codeberg...' -ForegroundColor Gray; $r = irm 'https://codeberg.org/api/v1/repos/Md-Amran/Mentor/releases/latest'; Write-Host ('>> Detected latest release: ' + $r.tag_name) -ForegroundColor Green; $u = ($r.assets | ? { $_.name -like '*Setup*.exe' } | select -first 1).browser_download_url; if (-not $u) { $u = 'https://codeberg.org/Md-Amran/Mentor/releases/download/' + $r.tag_name + '/MENTOR_Setup.exe' }; $f = $env:USERPROFILE + '\\Downloads\\MENTOR_Setup.exe'; Write-Host '>> Downloading MENTOR_Setup.exe...' -ForegroundColor White; curl.exe -# -L -o $f $u; Write-Host '\`n>> [SUCCESS] File saved directly to: ' + $f -ForegroundColor Green }"`,
      prompt: 'C:\\>',
      title: 'Command Prompt (CMD)'
    },
    bash: {
      install: 'curl -# -L -o ~/Downloads/MENTOR.apk $(curl -s https://codeberg.org/api/v1/repos/Md-Amran/Mentor/releases/latest | grep -o \'https://[^\"]*MENTOR.apk\' | head -n 1)',
      download: 'curl -# -L -o ~/Downloads/MENTOR.apk $(curl -s https://codeberg.org/api/v1/repos/Md-Amran/Mentor/releases/latest | grep -o \'https://[^\"]*MENTOR.apk\' | head -n 1)',
      prompt: '$',
      title: 'macOS & Linux Terminal (Bash)'
    }
  };

  const cliCommandText = document.getElementById('cliCommandText');
  const cliPromptSymbol = document.getElementById('cliPromptSymbol');
  const cliTitleOs = document.getElementById('cliTitleOs');
  const btnCopyCli = document.getElementById('btnCopyCli');
  const copyLabelText = document.getElementById('copyLabelText');

  const btnModeInstall = document.getElementById('btnModeInstall');
  const btnModeDownload = document.getElementById('btnModeDownload');
  const cliTabs = document.querySelectorAll('.cli-tab');

  const btnTogglePreview = document.getElementById('btnTogglePreview');
  const cliTerminalScreen = document.getElementById('cliTerminalScreen');
  const previewChevron = document.getElementById('previewChevron');

  const termModeLine = document.getElementById('termModeLine');
  const termReleaseDetected = document.getElementById('termReleaseDetected');
  const termDownloadLine = document.getElementById('termDownloadLine');
  const termSuccessLine = document.getElementById('termSuccessLine');
  const termFinalLine = document.getElementById('termFinalLine');

  function updateCliUI() {
    const config = cliCommands[currentCliOS] || cliCommands.powershell;
    const cmdStr = config[currentCliMode];

    if (cliCommandText) cliCommandText.textContent = cmdStr;
    if (cliPromptSymbol) cliPromptSymbol.textContent = config.prompt;
    if (cliTitleOs) cliTitleOs.textContent = config.title;

    if (termModeLine) {
      termModeLine.textContent = currentCliMode === 'install'
        ? '>> Mode: Download & Auto-Install MENTOR PC Ecosystem'
        : '>> Mode: Download Only (Save to Downloads Folder)';
    }

    if (termDownloadLine) {
      termDownloadLine.textContent = `>> Downloading MENTOR_Setup-${currentReleaseTag}.exe...`;
    }

    if (termSuccessLine) {
      termSuccessLine.textContent = currentCliMode === 'install'
        ? '>> [SUCCESS] Setup wizard initiated successfully!'
        : '>> [SUCCESS] File saved directly to your Downloads folder:';
    }

    if (termFinalLine) {
      termFinalLine.textContent = currentCliMode === 'install'
        ? '>> Follow the on-screen installer to complete installation.'
        : `>> Path: C:\\Users\\User\\Downloads\\MENTOR_Setup-${currentReleaseTag}.exe`;
    }
  }

  // OS Tab Clicks
  cliTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      cliTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentCliOS = tab.dataset.os || 'powershell';
      updateCliUI();
    });
  });

  // Mode Switch Clicks
  if (btnModeInstall && btnModeDownload) {
    btnModeInstall.addEventListener('click', () => {
      btnModeInstall.classList.add('active');
      btnModeDownload.classList.remove('active');
      currentCliMode = 'install';
      updateCliUI();
    });

    btnModeDownload.addEventListener('click', () => {
      btnModeDownload.classList.add('active');
      btnModeInstall.classList.remove('active');
      currentCliMode = 'download';
      updateCliUI();
    });
  }

  // Copy to Clipboard
  if (btnCopyCli) {
    btnCopyCli.addEventListener('click', async () => {
      const config = cliCommands[currentCliOS] || cliCommands.powershell;
      const cmdStr = config[currentCliMode];

      try {
        await navigator.clipboard.writeText(cmdStr);
      } catch (e) {
        const tempInput = document.createElement('textarea');
        tempInput.value = cmdStr;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
      }

      btnCopyCli.classList.add('copied');
      if (copyLabelText) copyLabelText.textContent = 'Copied!';
      setTimeout(() => {
        btnCopyCli.classList.remove('copied');
        if (copyLabelText) copyLabelText.textContent = 'Copy Command';
      }, 2200);
    });
  }

  // Preview Toggle Accordion
  if (btnTogglePreview && cliTerminalScreen) {
    btnTogglePreview.addEventListener('click', () => {
      const isOpen = cliTerminalScreen.classList.contains('open');
      if (isOpen) {
        cliTerminalScreen.classList.remove('open');
        if (previewChevron) previewChevron.classList.remove('rotate');
      } else {
        cliTerminalScreen.classList.add('open');
        if (previewChevron) previewChevron.classList.add('rotate');
      }
    });
  }

  // Fetch Codeberg Release
  async function fetchCodebergRelease() {
    try {
      const response = await fetch(CODEBERG_API, {
        headers: { 'Accept': 'application/json' }
      });
      if (!response.ok) return;
      const data = await response.json();
      if (!data || !data.tag_name) return;

      currentReleaseTag = data.tag_name;
      const displayTag = currentReleaseTag.toLowerCase().startsWith('v') ? currentReleaseTag : `v${currentReleaseTag}`;

      const navTag = document.querySelector('.version-tag');
      if (navTag) navTag.textContent = displayTag;

      const liveHeroVersion = document.getElementById('liveHeroVersion');
      if (liveHeroVersion) liveHeroVersion.textContent = `${displayTag} • Setup.exe`;

      const liveSetupVersion = document.getElementById('liveSetupVersion');
      if (liveSetupVersion) liveSetupVersion.textContent = `MENTOR_Setup-${displayTag}.exe`;

      const termRel = document.getElementById('termReleaseDetected');
      if (termRel) termRel.textContent = `>> Detected latest release: ${currentReleaseTag}`;

      if (Array.isArray(data.assets) && data.assets.length > 0) {
        data.assets.forEach(asset => {
          const name = asset.name || '';
          const dlUrl = asset.browser_download_url;
          const sizeMb = asset.size ? (asset.size / (1024 * 1024)).toFixed(1) + ' MB' : null;

          if (name.includes('Setup') && name.endsWith('.exe')) {
            const setupLink = document.getElementById('liveSetupLink');
            if (setupLink && dlUrl) setupLink.href = dlUrl;
            const setupSize = document.getElementById('setupMetaSize');
            if (setupSize && sizeMb) setupSize.textContent = `~${sizeMb}`;
          } else if (name.includes('RELEASE') || (name.endsWith('.exe') && !name.includes('Setup'))) {
            const portLink = document.getElementById('livePortableLink');
            if (portLink && dlUrl) portLink.href = dlUrl;
            const portSize = document.getElementById('portableMetaSize');
            if (portSize && sizeMb) portSize.textContent = `~${sizeMb}`;
          } else if (name.endsWith('.apk')) {
            const apkLink = document.getElementById('liveApkLink');
            if (apkLink && dlUrl) apkLink.href = dlUrl;
            const apkSize = document.getElementById('apkMetaSize');
            if (apkSize && sizeMb) apkSize.textContent = `~${sizeMb}`;
          }
        });
      } else {
        const setupLink = document.getElementById('liveSetupLink');
        if (setupLink) {
          setupLink.href = `https://codeberg.org/${CODEBERG_REPO}/releases/download/${currentReleaseTag}/MENTOR_Setup.exe`;
        }
        const portLink = document.getElementById('livePortableLink');
        if (portLink) {
          portLink.href = `https://codeberg.org/${CODEBERG_REPO}/releases/download/${currentReleaseTag}/MENTOR_RELEASE.exe`;
        }
        const apkLink = document.getElementById('liveApkLink');
        if (apkLink) {
          apkLink.href = `https://codeberg.org/${CODEBERG_REPO}/releases/download/${currentReleaseTag}/MENTOR.apk`;
        }
      }

      // Keep full ASCII banner in CMD & PowerShell commands
      if (cliCommands.cmd) {
        cliCommands.cmd.install = `powershell -Command "& { ${psBannerPrefix} Write-Host ' >> Mode: Download and Auto-Install MENTOR PC Ecosystem' -ForegroundColor Cyan; Write-Host '==========================================================================\`n' -ForegroundColor DarkGray; Write-Host '>> Downloading MENTOR_Setup.exe from Codeberg...' -ForegroundColor White; $f = $env:USERPROFILE + '\\Downloads\\MENTOR_Setup.exe'; curl.exe -# -L -o $f 'https://codeberg.org/${CODEBERG_REPO}/releases/download/${currentReleaseTag}/MENTOR_Setup.exe'; Write-Host '\`n>> [SUCCESS] Launching installer...' -ForegroundColor Green; Start-Process $f }"`;
        cliCommands.cmd.download = `powershell -Command "& { ${psBannerPrefix} Write-Host ' >> Mode: Download Only (Save to Downloads Folder)' -ForegroundColor Cyan; Write-Host '==========================================================================\`n' -ForegroundColor DarkGray; Write-Host '>> Downloading MENTOR_Setup.exe from Codeberg...' -ForegroundColor White; $f = $env:USERPROFILE + '\\Downloads\\MENTOR_Setup.exe'; curl.exe -# -L -o $f 'https://codeberg.org/${CODEBERG_REPO}/releases/download/${currentReleaseTag}/MENTOR_Setup.exe'; Write-Host '\`n>> [SUCCESS] File saved directly to: ' + $f -ForegroundColor Green }"`;
      }

      updateCliUI();
    } catch (e) {
      console.warn('Codeberg release sync fallback to local packages:', e);
    }
  }

  fetchCodebergRelease();
  updateCliUI();

  // Initialize cursor position on load
  setCursorPos(180, 150);
});
