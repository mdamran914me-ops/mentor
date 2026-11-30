#!/usr/bin/env bash
# ==============================================================================
# MENTOR — Ultra-Low Latency PC Remote Ecosystem
# Automated CLI Installer & Downloader (macOS & Linux)
# ==============================================================================

set -e

MODE="${1:-install}"
VERSION=""

clear

# Print ANSI Shadow ASCII Art Banner
echo -e "\033[1;37m"
cat << 'EOF'
███╗   ███╗███████╗███╗   ██╗████████╗ ██████╗ ██████╗     ██████╗ ██╗   ██╗     
████╗ ████║██╔════╝████╗  ██║╚══██╔══╝██╔═══██╗██╔══██╗    ██╔══██╗╚██╗ ██╔╝     
██╔████╔██║█████╗  ██╔██╗ ██║   ██║   ██║   ██║██████╔╝    ██████╔╝ ╚████╔╝█████╗
██║╚██╔╝██║██╔══╝  ██║╚██╗██║   ██║   ██║   ██║██╔══██╗    ██╔══██╗  ╚██╔╝ ╚════╝
██║ ╚═╝ ██║███████╗██║ ╚████║   ██║   ╚██████╔╝██║  ██║    ██████╔╝   ██║        
╚═╝     ╚═╝╚══════╝╚═╝  ╚═══╝   ╚═╝    ╚═════╝ ╚═╝  ╚═╝    ╚═════╝    ╚═╝        
███████╗██╗   ██╗██╗     ███████╗██╗ ██████╗  █████╗ ██████╗ 
╚══███╔╝██║   ██║██║     ██╔════╝██║██╔═══██╗██╔══██╗██╔══██╗
  ███╔╝ ██║   ██║██║     █████╗  ██║██║   ██║███████║██████╔╝
 ███╔╝  ██║   ██║██║     ██╔══╝  ██║██║▄▄ ██║██╔══██║██╔══██╗
███████╗╚██████╔╝███████╗██║     ██║╚██████╔╝██║  ██║██║  ██║
╚══════╝ ╚═════╝ ╚══════╝╚═╝     ╚═╝ ╚══▀▀═╝ ╚═╝  ╚═╝╚═╝  ╚═╝
 █████╗ ██╗    ██╗      █████╗ ██████╗ 
██╔══██╗██║    ██║     ██╔══██╗██╔══██╗
███████║██║    ██║     ███████║██████╔╝
██╔══██║██║    ██║     ██╔══██║██╔══██╗
██║  ██║██║    ███████╗██║  ██║██████╔╝
╚═╝  ╚═╝╚═╝    ╚══════╝╚═╝  ╚═╝╚═════╝ 
EOF
echo -e "\033[0m"

echo -e "\033[90m==========================================================================\033[0m"
if [ "$MODE" = "download" ]; then
    echo -e "\033[36m >> Mode: Download Only (Saving to ~/Downloads)\033[0m"
else
    echo -e "\033[36m >> Mode: Download & Setup MENTOR PC Ecosystem\033[0m"
fi
echo -e "\033[90m==========================================================================\033[0m"
echo ""

REPO="Md-Amran/Mentor"
API_URL="https://codeberg.org/api/v1/repos/${REPO}/releases/latest"

echo -e "\033[90m>> Checking latest release on Codeberg...\033[0m"

VERSION=$(curl -sSL "$API_URL" | grep -o '"tag_name": *"[^"]*"' | head -n 1 | cut -d '"' -f 4 || true)

if [ -z "$VERSION" ]; then
    VERSION="v1.2.0"
    echo -e "\033[33m>> Could not fetch live tag. Defaulting to ${VERSION}.\033[0m"
else
    echo -e "\033[32m>> Detected latest release: ${VERSION}\033[0m"
fi

DOWNLOAD_DIR="${HOME}/Downloads"
mkdir -p "$DOWNLOAD_DIR"

FILE_NAME="MENTOR_Setup.exe"
TARGET_FILE="${DOWNLOAD_DIR}/${FILE_NAME}"

DOWNLOAD_URL="https://codeberg.org/${REPO}/releases/download/${VERSION}/MENTOR_Setup.exe"

echo -e "\033[37m>> Downloading ${FILE_NAME}...\033[0m"

# Download with progress bar using curl
if ! curl -# -L "$DOWNLOAD_URL" -o "$TARGET_FILE" 2>/dev/null; then
    # Fallback to main branch raw
    FALLBACK_URL="https://codeberg.org/${REPO}/raw/branch/main/MENTOR_Setup.exe"
    curl -# -L "$FALLBACK_URL" -o "$TARGET_FILE"
fi

echo ""
echo -e "\033[90m==========================================================================\033[0m"
echo -e "\033[32m>> [SUCCESS] Download completed successfully!\033[0m"
echo -e "\033[36m>> File location: ${TARGET_FILE}\033[0m"

if [ "$MODE" = "install" ]; then
    if command -v wine >/dev/null 2>&1; then
        echo -e "\033[32m>> Wine detected. Launching installer...\033[0m"
        wine "$TARGET_FILE" &
    else
        echo -e "\033[33m>> Note: To run Windows .exe on Linux/macOS, use Wine or transfer to your Windows PC.\033[0m"
    fi
fi

echo -e "\033[37m>> Thank you for using MENTOR.\033[0m"
echo ""
