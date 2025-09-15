# 🔧 Browser Cache Clearing Guide

## Problem
The frontend is showing 401 Unauthorized errors because it has cached authentication for a non-existent user.

## Quick Fix Options

### Option 1: Hard Refresh (Easiest)
1. **Chrome/Edge**: Press `Ctrl + Shift + R` (Windows/Linux) or `Cmd + Shift + R` (Mac)
2. **Firefox**: Press `Ctrl + Shift + R` (Windows/Linux) or `Cmd + Shift + R` (Mac)
3. **Safari**: Press `Cmd + Option + R`

### Option 2: Incognito/Private Mode
1. Open a new incognito/private window
2. Go to `http://localhost:3000`
3. Login with admin credentials

### Option 3: Manual Cache Clear (Most Thorough)

#### Chrome/Edge:
1. Press `F12` to open Developer Tools
2. Click **Application** tab
3. In left sidebar, expand **Storage**
4. Click **Clear storage** button
5. Check all boxes and click **Clear site data**

#### Firefox:
1. Press `F12` to open Developer Tools
2. Click **Storage** tab
3. Right-click on `localhost:3000`
4. Select **Delete All**

#### Safari:
1. Press `Cmd + Option + I` to open Developer Tools
2. Click **Storage** tab
3. Select all items and click **Delete**

## After Clearing Cache

1. **Login with correct credentials:**
   - Email: `admin@akkukachasma.com`
   - Password: `Admin@123`

2. **Test Delhivery Integration:**
   - Visit: `http://localhost:3000/track-order`
   - Enter order ID: `68a3b6f7725408f429688e17`
   - Verify tracking works

## Expected Result
- ✅ No more 401 errors
- ✅ Admin dashboard loads
- ✅ Order tracking functional
- ✅ Delhivery integration working

## If Still Having Issues
1. Try a different browser
2. Restart both servers:
   ```bash
   # Backend
   cd akkukachasma_be && npm run dev
   
   # Frontend (new terminal)
   cd akkukachasma_fe && npm run dev
   ```
3. Check that backend is running on port 8000
4. Check that frontend is running on port 3000 