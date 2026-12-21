# Grounded

A lightweight, local-first web app for daily check-ins, reflection prompts, life compass actions, and completed wins. Built with plain HTML, CSS, and JavaScript—no backend, no accounts, and no cloud sync required.

## ✨ Features

- **Daily Check-In Editor:** Mood tracking, tags, structured reflection prompts, autosave, word/character counts, and streak tracking.
- **Life Compass & Tada:** Break goals into small actionable steps, mark wins complete, and promote milestones to the **Hall of Fame**.
- **Themes & Typography:** Multiple light and dark themes (including high-contrast and muted palettes), customizable font families, and adjustable text sizing.
- **Welcome Guide:** Built-in onboarding modal explaining privacy, local storage, and backups on first visit.
- **Client-Side Lock Screen:** Optional password/PIN gate using Web Crypto (`crypto.subtle` SHA-256) with a 15-minute idle auto-lock.
- **Portable Backups:** One-click JSON export and import (with legacy backup compatibility) so you can snapshot your progress or move between devices.

## 🔒 Data & Privacy

- **100% Local Storage:** All journal entries, Compass items, Hall of Fame wins, and preferences live strictly in your browser's `localStorage`. Nothing is uploaded to a server.
- **No Default Password:** The app starts unlocked. You can set a password or PIN anytime in **Settings → Security & Lock**.
- **Backups Matter:** Clearing browser site data or switching browsers/devices will not carry your entries over automatically. Use **Export Backup** regularly to save a JSON copy.
- **Security Note:** The lock screen is a client-side privacy gate designed to prevent casual glances or idle walk-aways—not a replacement for full-disk encryption on a shared or compromised device.

## 🚀 Running & Hosting

Grounded is a static web app consisting of three core files:

- `index.html`
- `styles.css`
- `script.js`

### Option 1: GitHub Pages (Recommended)
1. Push the files to a GitHub repository.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch** (`main` / `/ (root)`).
4. Open the generated `https://` URL. (HTTPS ensures `crypto.subtle` works reliably across browsers.)

### Option 2: Local or Custom Static Host
Upload `index.html`, `styles.css`, and `script.js` to any HTTPS static host. Keeping the same URL and `localStorage` key names ensures your saved data carries over seamlessly across future updates.

## 📦 Updating Without Losing Data

Because `localStorage` is tied to your browser and site origin (URL):
- Pushing updated HTML/CSS/JS to the **same URL** preserves all existing entries and settings automatically.
- Moving to a **different domain or protocol** (e.g., `file://` → `https://`) starts a fresh storage bucket—export a JSON backup before migrating and import it on the new URL.

## 📄 License
Copyright 2026 David Rich

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
